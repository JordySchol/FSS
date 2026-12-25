#!/usr/bin/env python3
"""Update FSS citing publications from ALL official FSS research outputs.

The curated source list lives in data/official-sources.json. Sources without
a DOI are matched conservatively by exact title and publication year. If a
source is not indexed, the output explicitly reports its missing coverage.

python3 scripts/sync_publications.py  # limited, best-effort keyless first-page refresh
OPENALEX_API_KEY=... python3 scripts/sync_publications.py  # full cursor pagination
No credentials are written into the public website.
"""
from __future__ import annotations

import json
import os
import re
import sys
import time
import unicodedata
from datetime import datetime, timezone
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode, quote
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / 'data' / 'literature.js'
SOURCES = ROOT / 'data' / 'official-sources.json'
API_ROOT = 'https://api.openalex.org'
MAX_PAGES = 10
API_KEY = os.environ.get('OPENALEX_API_KEY', '').strip()


def get_json(path: str, params: dict | None = None) -> dict:
    query = dict(params or {})
    if API_KEY:
        query['api_key'] = API_KEY
    url = API_ROOT + path + ('?' + urlencode(query) if query else '')
    for attempt in range(3):
        try:
            req = Request(url, headers={
                'Accept': 'application/json',
                'User-Agent': 'FSS-publication-index/0.3',
            })
            with urlopen(req, timeout=25) as response:
                return json.load(response)
        except HTTPError as exc:
            if exc.code in (429, 500, 502, 503, 504) and attempt < 2:
                time.sleep(2**attempt + 1)
                continue
            raise RuntimeError(f'OpenAlex returned HTTP {exc.code}: {exc.reason}') from exc
        except (URLError, TimeoutError) as exc:
            if attempt < 2:
                time.sleep(2**attempt + 1)
                continue
            raise RuntimeError(f'OpenAlex request failed: {exc}') from exc
    raise RuntimeError('OpenAlex request failed')


def normalize_title(value: str) -> str:
    """Compare source titles strictly despite punctuation or diacritics."""
    value = unicodedata.normalize('NFKD', value or '')
    value = ''.join(ch for ch in value if not unicodedata.combining(ch))
    return re.sub(r'[^a-z0-9]+', ' ', value.lower()).strip()


def work_id(work: dict) -> str:
    identifier = str(work.get('id') or '').rsplit('/', 1)[-1]
    return identifier if re.fullmatch(r'W\d+', identifier) else ''


def resolve_source(source: dict) -> str:
    """DOI wins; non-DOI sources must match the complete title AND year."""
    provided = str(source.get('openalexId') or '').rsplit('/', 1)[-1]
    if re.fullmatch(r'W\d+', provided):
        return work_id(get_json('/works/' + provided))
    doi = (source.get('doi') or '').strip()
    if doi:
        return work_id(get_json('/works/doi:' + quote(doi, safe='')))

    title = (source.get('title') or '').strip()
    year = source.get('year')
    if not title or not year:
        return ''
    response = get_json('/works', {
        'search': title,
        'filter': 'publication_year:' + str(year),
        'per_page': 25,
        'select': 'id,display_name,publication_year',
    })
    expected = normalize_title(title)
    for candidate in response.get('results') or []:
        if (candidate.get('publication_year') == year
                and normalize_title(candidate.get('display_name')) == expected):
            return work_id(candidate)
    return ''


def normalize_work(work: dict) -> dict:
    authorships = work.get('authorships') or []
    names = [a.get('author', {}).get('display_name', '').strip() for a in authorships]
    names = [name for name in names if name]
    authors = ', '.join(names[:5]) + (' et al.' if len(names) > 5 else '')
    source = ((work.get('primary_location') or {}).get('source') or {}).get('display_name') or ''
    doi = re.sub(r'^https?://(dx\.)?doi\.org/', '', work.get('doi') or '', flags=re.I)
    return {
        'title': work.get('display_name') or 'Untitled publication',
        'authors': authors,
        'authorDetails': [{'id': (a.get('author') or {}).get('id') or '', 'name': (a.get('author') or {}).get('display_name') or ''} for a in authorships if (a.get('author') or {}).get('display_name')],
        'countries': sorted({c for a in authorships for c in ((a.get('countries') or []) + [i.get('country_code') for i in (a.get('institutions') or [])]) if c}),
        'year': work.get('publication_year'),
        'publication_date': work.get('publication_date') or '',
        'venue': source,
        'doi': doi,
        'url': ('https://doi.org/' + doi) if doi else work.get('id', ''),
        'openalex_id': work.get('id', ''),
    }


def main() -> int:
    if not API_KEY:
        print('OpenAlex API key not configured. Attempting a limited keyless first-page refresh.')

    config = json.loads(SOURCES.read_text(encoding='utf-8'))
    sources = config['sources']
    if not sources or len({s['id'] for s in sources}) != len(sources):
        raise ValueError('Official source list must be nonempty and have unique IDs')

    resolved = {}
    coverage = []
    for source in sources:
        resolved_id = ''
        issue = ''
        try:
            resolved_id = resolve_source(source)
            if not resolved_id:
                issue = 'Not found in OpenAlex by DOI or exact title and year'
        except Exception as exc:
            issue = f'Lookup failed: {exc}'
        coverage.append({
            'id': source['id'],
            'title': source['title'],
            'languages': source.get('languages', []),
            'openalexId': resolved_id or None,
            'indexed': bool(resolved_id),
            'note': issue,
        })
        if resolved_id:
            resolved[source['id']] = resolved_id

    if not resolved:
        raise RuntimeError('None of the official publications could be resolved; retaining old snapshot')

    # OpenAlex OR semantics: cites:W123|W456. One query, no double counting.
    ids = list(dict.fromkeys(resolved.values()))
    result = []
    seen = set()
    cursor = '*'
    total = None
    source_work_ids = set(ids)
    official_dois = {str(s.get('doi') or '').lower() for s in sources if s.get('doi')}
    for page in range(MAX_PAGES if API_KEY else 1):
        # A verified OpenAlex key is needed for reliable cursor paging beyond page one.
        # Keyless mode uses one non-cursor request, avoiding an empty permanent index.
        parameters = {
            'filter': 'cites:' + '|'.join(ids),
            'sort': 'publication_date:desc',
            'per_page': 100,
            'select': 'id,display_name,publication_year,publication_date,doi,authorships,primary_location,referenced_works',
        }
        if API_KEY:
            parameters['cursor'] = cursor
        response = get_json('/works', parameters)
        total = (response.get('meta') or {}).get('count')
        works = response.get('results') or []
        for work in works:
            normalized = normalize_work(work)
            wid = work_id(work)
            key = normalized['doi'].lower() or wid
            if not key or key in seen or wid in source_work_ids or normalized['doi'].lower() in official_dois:
                continue
            seen.add(key)
            # Record the sources actually cited, without claiming the citing
            # article used or validated any language of the source survey.
            references = {
                str(ref).rsplit('/', 1)[-1] for ref in work.get('referenced_works') or []
            }
            normalized['citesOfficial'] = [
                sid for sid, source_id in resolved.items() if source_id in references
            ]
            result.append(normalized)
        cursor = (response.get('meta') or {}).get('next_cursor')
        if not cursor or not works:
            break

    result.sort(key=lambda item: item.get('publication_date', ''), reverse=True)
    unresolved = [c for c in coverage if not c['indexed']]
    truncated = bool(total is not None and total > len(result))
    payload = {
        'source': 'OpenAlex',
        'baseDoi': sources[0].get('doi') or '',
        'sourceIds': [s['id'] for s in sources],
        'sourceCoverage': coverage,
        'lastUpdated': datetime.now(timezone.utc).isoformat(),
        'status': 'partial' if unresolved or truncated else 'ok',
        'syncMode': 'keyed' if API_KEY else 'keyless_first_page',
        'totalReported': total,
        'truncated': truncated,
        'works': result,
    }
    # Preserve first detection across daily refreshes, including temporarily missing works.
    prefix = 'window.FSS_LITERATURE = '
    previous = {}
    if OUTPUT.exists():
        old = OUTPUT.read_text(encoding='utf-8')
        if prefix in old:
            previous = json.loads(old.split(prefix, 1)[1].strip().rstrip(';'))
    first_seen = dict(previous.get('firstSeen') or {})
    def citation_key(w):
        return (w.get('doi') or '').lower() or (w.get('openalex_id') or '').rsplit('/', 1)[-1]
    for w in previous.get('works', []):
        key = citation_key(w)
        if key:
            first_seen.setdefault(key, w.get('firstDetectedAt') or '')
    baseline_exists = bool(previous.get('lastUpdated')) and previous.get('status') == 'ok'
    for w in result:
        key = citation_key(w)
        if key:
            first_seen.setdefault(key, payload['lastUpdated'] if baseline_exists else '')
            w['firstDetectedAt'] = first_seen[key]
    payload['firstSeen'] = first_seen
    content = '/* AUTO-GENERATED. Do not edit manually. */\nwindow.FSS_LITERATURE = ' + json.dumps(payload, indent=2, ensure_ascii=False) + ';\n'
    temporary = OUTPUT.with_suffix('.tmp')
    temporary.write_text(content, encoding='utf-8')
    temporary.replace(OUTPUT)
    if os.environ.get('FSS_WEEKLY_SNAPSHOT') == '1':
        history_path = ROOT / 'data' / 'citation-history.js'
        prefix = 'window.FSS_CITATION_HISTORY = '
        history = json.loads(history_path.read_text(encoding='utf-8').strip()[len(prefix):].rstrip(';')) if history_path.exists() else []
        from datetime import timedelta
        local = datetime.now(timezone(timedelta(hours=9)))
        friday = (local.date() - timedelta(days=(local.weekday()-4)%7)).isoformat()
        snapshot = {'date': friday, 'capturedAt': payload['lastUpdated'], 'unique': len(result),
                    'researchUnique': sum(any(sid != 'validation-abstract-2026' for sid in w['citesOfficial']) for w in result),
                    'counts': {sid: sum(sid in w['citesOfficial'] for w in result) if sid in resolved else None for sid in payload['sourceIds']},
                    'workKeys': [w['doi'].lower() or w['openalex_id'].rsplit('/', 1)[-1] for w in result],
                    'partial': payload['status'] != 'ok'}
        history = [h for h in history if h['date'] != friday] + [snapshot]
        history.sort(key=lambda h: h['date'])
        history_path.write_text(prefix + json.dumps(history, ensure_ascii=False, indent=2) + ';\n', encoding='utf-8')
    print(f'Updated {OUTPUT}: {len(result)} unique citing works across {len(resolved)}/{len(sources)} sources (mode: {payload["syncMode"]})')
    if unresolved:
        print('Source coverage incomplete:', ', '.join(s['id'] for s in unresolved))
    return 0


if __name__ == '__main__':
    try:
        sys.exit(main())
    except Exception as exc:
        print('ERROR: Sync failed; last good snapshot remains unchanged. ' + str(exc), file=sys.stderr)
        sys.exit(1)
