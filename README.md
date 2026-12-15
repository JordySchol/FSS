# Forgotten Spine Score website, version 0.5

A responsive, static, multilingual FSS website. No framework, build step, database, hosting contract or accounts are needed to use the pages and the self-assessment.

## What is included

- **Home:** A new branded motion experience inspired by the FSS logo, including an animated hero dot mark and a three-act scroll-controlled dot constellation (scattered awareness -> S-shaped pattern -> quiet perspective). Respects reduced-motion preferences, keyboard access and mobile layouts. No animation libraries.
- **The concept:** the rationale for spine awareness as a patient-reported outcome, distinguished from pain/disability PROMs.
- **Questionnaires:** the original English, Italian and Japanese developer-provided PDF version 1.0 (2026), with clickable PDF previews.
- **News:** dated announcements for the May 2024 ISSLS Clinical Science Research Grant and the 22 May 2025 FSS study protocol, with official links and a locally hosted award photograph.
- **Publications:** verified original protocol, a clearly labeled 2026 conference abstract, an OpenAlex incoming-citation index with displayed update/coverage status, and consent-controlled third-party Altmetric/Dimensions DOI badges.
- **The team:** a team overview ordered Luca Ambrosio, Jordy Schol, Gianluca Vadalà and Daisuke Sakai, with individual profiles. Institutions (Campus Bio-Medico, Tokai and Juntendo) appear separately from Scientific Societies & Support (ISSLS funding and AO Spine international outreach/translation support).
- **Take the FSS:** all 18 questions, English/Italian/Japanese, responsive one-at-a-time interface, N/A selection, progress indicator, CSV export and print summary. No patient responses are transmitted or stored by the website.
- **For researchers:** study details, citation, translation and implementation cautions.

## Keeping the FSS publication index current

The **Official research & studies** section and the **Research citing the FSS** section are linked. The website tracks every official work as a possible OpenAlex citation source, rather than following only the original 2025 protocol.

- `data/official-sources.json` is the maintained list of source IDs, titles, publication years, DOIs (when available), and questionnaire languages.
- `app.js` is the presentation list for those studies. Its IDs and survey languages should match the JSON file.
- `scripts/sync_publications.py` resolves the listed sources in OpenAlex and searches for articles citing **any** indexed source. Results are deduplicated and official papers are not included as their own citing publications.
- Records without a DOI, including some conference abstracts, are matched only when an OpenAlex result has the same normalized title and year. Unresolved sources are reported as **partial coverage**, not as zero citations.
- `data/literature.js` is an automatically generated snapshot. The scheduled workflow attempts a daily first-page OpenAlex update even without an API key. A free `OPENALEX_API_KEY` GitHub Actions secret is recommended for more reliable refreshes and cursor pagination beyond the first page. The website can also attempt a live preview if no saved snapshot is available. The saved index only shows an update date after a successful sync.

Survey language chips (🇬🇧 English, 🇮🇹 Italian, 🇯🇵 Japanese) label the **languages included in each study**. They do not imply validation status. Add or update the `languages` field in both the official source configuration and presentation data after verifying the publication. The publication search box matches title, author, year, journal, type, and language names or codes.

## Team credits and FSS website contact

The **Team** page keeps the four founding researchers in large portrait cards. A separate compact `Contributors & collaborators` section lists Elisabetta de Rinaldis, Shota Tamagawa, and Koichi Seto. Those contributors do not have separate profile pages. Only verified matching LinkedIn links are displayed.

A shared **contact form** appears at the bottom of the Team and For researchers pages. Visitors can select Jordy, Luca, Gianluca, Daisuke, or all four. The form creates a prefilled `mailto:` draft with an `[FSS website]` subject; it does not transmit data to a web server or send email automatically. Addresses are constructed client-side from numeric character arrays in `app.js` to deter simple scraping and the form includes a honeypot field. **This is not strong spam protection**: a determined crawler can inspect the JavaScript. To receive messages directly through a hosted form, set up a verified relay service with server-side CAPTCHA, rate limits and appropriate data-protection notices before replacing the mailto behavior.

News card and article dates are displayed as month and year; the underlying precise publication or meeting dates should remain documented in citations and original research records.

## Website code guide (start here)

This is a static HTML/CSS/JavaScript website. Comments inside the source files identify the parts you are most likely to edit. Changes to `main` will update GitHub Pages once it is configured.

| File | What it controls | Most common edits |
| --- | --- | --- |
| `index.html` | Site shell, header, navigation, footer and SEO instructions | Menu labels, logo, search visibility |
| `styles.css` | Fonts, colors, responsive layout, cards and animation styling | Overall visual design |
| `app.js` | All website pages, team, news, publications, survey interface and navigation | Text and layout of individual pages |
| `motion.js` | Animated homepage dots and scroll effects | Shapes, timing, motion and accessibility |
| `data/questionnaires.js` | Official survey wording in English, Italian and Japanese | Questions and translations, only after confirming the source PDFs |
| `data/literature.js` | Generated incoming citation index | Normally do **not** edit by hand |
| `scripts/sync_publications.py` | Retrieves citing publications from OpenAlex | Citation-sync settings |
| `.github/workflows/update-literature.yml` | Daily automatic citation refresh | Update schedule |
| `assets/` | FSS logo, official PDFs and questionnaire previews | Images and PDFs |
| `robots.txt` | Requests that compliant crawlers avoid this development site | Crawling restrictions |

### Development-stage search visibility

The site's `index.html` contains `noindex, nofollow, noarchive` directives for compliant search engines. The `robots.txt` file contains `User-agent: *` and `Disallow: /`. These are **requests, not privacy protections**: an accessible GitHub Pages website and a public GitHub repository can still be opened by anyone with the link, and some bots ignore the directives. Search indexing can take time to change. To launch publicly later, remove the robots meta tags and change or remove the `robots.txt` disallow rule.

**Tip:** To edit a page's text, open `app.js`, find the nearby comment `HOME PAGE`, `CONCEPT PAGE`, `TEAM PAGE`, `PUBLICATIONS PAGE`, or `DIGITAL SURVEY`, and edit the relevant function. To edit the visual appearance, start with `styles.css` and its `DESIGN TOKENS` comment. To edit dot animations, open `motion.js`.

## Preview locally

Open `index.html` in a recent browser. For the most reliable preview (and for browser consoles / deployment parity), use a local web server:

```sh
cd fss-website-v0.4
python3 -m http.server 8080
```

Visit `http://localhost:8080`.

## Publish it

This project is deployable on **GitHub Pages, Netlify, Cloudflare Pages, Vercel Static** or any ordinary web server. Upload the contents, retaining all paths. Set the published directory to `/` (no build command).

For GitHub Pages, push this directory to a GitHub repository. In Settings > Pages, select "Deploy from a branch" and select the primary branch and `/ (root)` folder. Hash routes (`#/survey`, `#/team/jordy-schol`) work on static hosts without special rewrites.

## Set up automatic publication tracking

The provided `scripts/sync_publications.py` resolves the original FSS protocol by DOI (`10.3389/fsurg.2025.1547829`), uses OpenAlex's **incoming citations** filter, deduplicates works, and regenerates `data/literature.js` with publication metadata. The provided GitHub Actions workflow runs daily and commits the updated snapshot.

1. Create a free OpenAlex account at <https://openalex.org/> and obtain an API key. Do **not** put it in any public website source file.
2. In the GitHub repository: **Settings > Secrets and variables > Actions > New repository secret**. Name it `OPENALEX_API_KEY` and paste the key.
3. Make sure GitHub Actions is enabled and workflow permissions allow writing repository contents. In the **Actions** tab, run "Update FSS citation index" once using *Run workflow*.
4. Check that `data/literature.js` was updated and that the Publications page displays real citing works. The daily workflow refreshes the snapshot afterwards.

To refresh locally:

```sh
export OPENALEX_API_KEY='paste-key-here'
python3 scripts/sync_publications.py
```

The script leaves the last good snapshot intact if the API fails. Without a configured secret, the site explicitly says the automatic bibliography is not yet synchronized. No papers or citation counts are invented.

### Altmetric and Dimensions

DOI badges are embedded from:

- Altmetric: `https://embed.altmetric.com/assets/embed.js`
- Dimensions: `https://integration-badge.dimensions.ai/static/ai/badge.js`

Both require Internet access and relevant indexed data, and may be blocked by content blockers or institutional browsers. A missing badge is **not** proof of zero mentions or citations. Confirm vendor terms and domain registration requirements when deploying. Badge data providers may have different data coverage than OpenAlex.

## Digital scoring and research ethics

**Important:** The uploaded English, Italian and Japanese forms supply 18 items and six answer categories, but they do not provide a complete official scoring and missing-data specification. The site's 0-100 calculation is deliberately labeled **"exploratory awareness index, NOT an official FSS score."** It averages answered items on this illustrative direction: Never=100, Rarely=75, Sometimes=50, Often=25, Always=0, and excludes N/A. It is solely a descriptive example. Do not publish or clinically interpret it as the validated FSS score. Replace with an officially approved algorithm, including minimum completion requirements, if/when confirmed with the developers and published evidence.

The survey is fully local to the browser tab. Its only export is a downloaded CSV or print action initiated by the participant. No analytics, cookies, patient logins, persistent storage or server submission are built in. It is **not** a research electronic-data-capture platform. Research data collection requires a separate consent/ethics/security workflow.

## Scientific and attribution notes

- Official study protocol: Ambrosio L, Schol J, et al. *Frontiers in Surgery*, 22 May 2025. DOI: <https://doi.org/10.3389/fsurg.2025.1547829>.
- Official contributors/affiliations are grounded in the protocol, whose corresponding authors are Sakai and Vadalà; the uploaded PDFs credit Ambrosio and Schol as questionnaire developers.
- Campus Bio-Medico University of Rome, Tokai University School of Medicine, and Juntendo University are research institutions named in the study protocol. The original publication explicitly acknowledges partial funding from the **ISSLS 2024 Clinical Research Grant**. This does not mean that ISSLS has approved or endorsed this new website. AO Spine outreach and translation support was specified by the FSS development team for this update; agree on public-facing phrasing and use of organizational marks before launch.
- The 2026 *Journal of Spine Research* item is listed as a **conference abstract**, not as a full journal validation paper.
- Availability of a language version does **not** itself imply its independent cultural/psychometric validation. The source files are the PDFs supplied by the FSS developer for this project.
- Team pages are intentionally factual and concise, with initials rather than unlicensed/generated headshots. Professional photographs, biographies and institutional logos can be added once permission and approved text are supplied.
- Before public launch, confirm redistribution rights for the questionnaires, agree on final profile wording with the named researchers, approve the institutional names and society acknowledgements, and confirm approved scoring rules.

## Project layout

```
index.html                One-page static site shell
styles.css                Responsive visual design
app.js                    Pages, hash routing, survey and badges
motion.js                 Home-only scroll motion, pointer parallax and cleanup
data/questionnaires.js    Transcribed items and language UI strings

data/literature.js        Scheduled citation snapshot, initially blank
assets/fss-logo.png       Original logo supplied by the FSS developer
assets/questionnaires/    Three original PDFs and rendered previews
scripts/sync_publications.py
.github/workflows/update-literature.yml
```

## Sources

- <https://doi.org/10.3389/fsurg.2025.1547829>
- <https://jglobal.jst.go.jp/en/detail?JGLOBAL_ID=202602266407722390>
- <https://help.openalex.org/api/authentication/>
- <https://help.openalex.org/how-to/api-recipes/>
- <https://help.altmetric.com/en/articles/9806913>
- <https://integration-badge.dimensions.ai/>