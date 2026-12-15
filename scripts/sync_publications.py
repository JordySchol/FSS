#!/usr/bin/env python3
"""Update the FSS citing-publications snapshot from OpenAlex.

Run locally with an environment variable:
    OPENALEX_API_KEY=... python3 scripts/sync_publications.py

No keys are written to the published website. Works are discovered by an
incoming citation to the original 2025 FSS protocol, NOT by title searches.
This avoids including unrelated 'forgotten spine' publications.
"""
from __future__ import annotations
import json
import os
import sys
import time
from pathlib import Path
from datetime import datetime, timezone
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode, quote
from urllib.request import Request, urlopen

# CONFIGURATION: where to write the generated publication data and which DOI to track.
ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / 'data' / 'literature.js'
BASE_DOI = '10.3389/fsurg.2025.1547829'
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
            req = Request(url, headers={'Accept': 'application/json', 'User-Agent': 'FSS-publication-index/0.2'})
            with urlopen(req, timeout=20) as response:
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


def normalize_work(work: dict) -> dict:
    authorships = work.get('authorships') or []
    names = [a.get('author', {}).get('display_name', '').strip() for a in authorships]
    names = [name for name in names if name]
    authors = ', '.join(names[:5]) + (' et al.' if len(names) > 5 else '')
    source = ((work.get('primary_location') or {}).get('source') or {}).get('display_name') or ''
    doi = (work.get('doi') or '').removeprefix('https://doi.org/').removeprefix('http://doi.org/')
    return {
        'title': work.get('display_name') or 'Untitled publication',
        'authors': authors,
        'year': work.get('publication_year'),
        'publication_date': work.get('publication_date') or '',
        'venue': source,
        'doi': doi,
        'url': ('https://doi.org/' + doi) if doi else work.get('id', ''),
        'openalex_id': work.get('id', ''),
    }


# MAIN ENTRY POINT: fetch and normalize citing works; keep the previous snapshot on failure.
def main() -> int:
    if not API_KEY:
        print('OPENALEX_API_KEY is not set. Existing snapshot retained. See README.md.')
        return 0
    print('Resolving source DOI with OpenAlex...', flush=True)
    original = get_json('/works/doi:' + quote(BASE_DOI, safe=''))
    work_id = (original.get('id') or '').rsplit('/', 1)[-1]
    if not work_id.startswith('W'):
        raise RuntimeError('Could not resolve the founding FSS work in OpenAlex')
    print('Fetching citing works for', work_id, flush=True)
    result = []
    seen = set()
    cursor = '*'
    total = None
    for page in range(MAX_PAGES):
        response = get_json('/works', {
            'filter': 'cites:' + work_id,
            'sort': 'publication_date:desc',
            'per_page': 100,
            'cursor': cursor,
            'select': 'id,display_name,publication_year,publication_date,doi,authorships,primary_location',
        })
        total = (response.get('meta') or {}).get('count')
        works = response.get('results') or []
        for work in works:
            normalized = normalize_work(work)
            key = normalized['doi'].lower() or normalized['openalex_id']
            if key and key not in seen and normalized['doi'].lower() != BASE_DOI:
                result.append(normalized)
                seen.add(key)
        cursor = (response.get('meta') or {}).get('next_cursor')
        if not cursor or not works:
            break
        if page + 1 >= MAX_PAGES:
            break
    result.sort(key=lambda work: work.get('publication_date', ''), reverse=True)
    data = {
        'source': 'OpenAlex',
        'baseDoi': BASE_DOI,
        'lastUpdated': datetime.now(timezone.utc).isoformat(),
        'status': 'ok',
        'totalReported': total,
        'truncated': bool(total is not None and total > len(result)),
        'works': result,
    }
    content = '/* AUTO-GENERATED. Do not edit manually. */\nwindow.FSS_LITERATURE = ' + json.dumps(data, indent=2, ensure_ascii=False) + ';\n'
    temporary = OUTPUT.with_suffix('.tmp')
    temporary.write_text(content, encoding='utf-8')
    temporary.replace(OUTPUT)
    print(f'Updated {OUTPUT}: {len(result)} citing works (reported: {total})')
    return 0


if __name__ == '__main__':
    try:
        sys.exit(main())
    except Exception as exc:
        print('ERROR: Sync failed; last good snapshot remains unchanged. ' + str(exc), file=sys.stderr)
        sys.exit(1)