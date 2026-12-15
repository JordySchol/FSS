// Quick deployment guard. Run: node scripts/check_site.mjs
// Protects against malformed asset links, missing uploads and lost routes.
import fs from 'node:fs';
import assert from 'node:assert/strict';
const exists = path => fs.existsSync(path);
const html = fs.readFileSync('index.html','utf8');
const app = fs.readFileSync('app.js','utf8');
const styles = fs.readFileSync('styles.css','utf8');
const srcs = [...html.matchAll(/<script\s+src="([^"]+)"/g)].map(m=>m[1]);
const hrefs = [...html.matchAll(/<link\s+rel="stylesheet"\s+href="([^"]+)"/g)].map(m=>m[1]);
assert.equal(srcs.length,4,'Expected four website scripts');
assert.equal(hrefs.length,1,'Expected one stylesheet');
for(const asset of [...srcs,...hrefs]){
  const path = asset.split('?')[0];
  assert.ok(exists(path),'Missing asset: '+path);
}
assert.ok(html.includes('data-nav="news"'),'News navigation missing');
assert.ok(html.includes('href="#/news"'),'News link missing');
assert.ok(app.includes("else if(route==='news')"),'News route missing');
assert.ok(app.includes("id:'issls-grant-2024'"),'Grant announcement missing');
assert.ok(app.includes("id:'protocol-2025'"),'Protocol announcement missing');
assert.ok(exists('assets/news/issls-clinical-grant-2024.webp'),'News photo missing');
assert.ok(styles.includes('.news-grid'),'News styling missing');
assert.ok(styles.includes('/* RESPONSIVE PASS (Dec 2026)'),'Mobile styling audit missing');
assert.ok(styles.includes('.badge-stack .badge-item'),'Badge alignment rules missing');
assert.ok(styles.includes('justify-content:center'),'Badge centering missing');
for(const width of [1120,740,560,380]){
  assert.ok(styles.includes('@media(max-width:'+width+'px)'),'Missing responsive breakpoint '+width);
}
assert.ok(html.includes('name="viewport"'),'Mobile viewport meta tag missing');

assert.ok(app.includes("window.__dimensions_embed.addBadges()"),'Dynamic Dimensions badge refresh missing');
assert.ok(app.includes("window._altmetric_embed_init("),'Dynamic Altmetric badge refresh missing');
assert.ok(!app.slice(app.indexOf('function loadBadges(){'),app.indexOf('// ROUTER:')).includes('.forEach(script=>script.remove())'),'Do not remove badge scripts while refreshing');
assert.ok(app.includes('data-style="small_circle"'),'Circular Dimensions style missing');

assert.ok(app.includes("when:'May 2025'"),'News dates should display month and year only');
assert.ok(app.includes("when:'May 2024'"),'Grant date should display month and year only');
for(const collaborator of ['Elisabetta de Rinaldis','Shota Tamagawa','Koichi Seto']){
  assert.ok(app.includes("name:'"+collaborator+"'"),'Missing supporting contributor: '+collaborator);
}
assert.ok(app.includes("contactBox('team')"),'Team page contact form missing');
assert.ok(app.includes("contactBox('researchers')"),'Researchers page contact form missing');
assert.ok(app.includes('fss-contact-form'),'Contact form handler missing');
assert.ok(app.includes('[FSS website] '),'Email draft must identify website source');
assert.ok(styles.includes('.contributor-grid'),'Contributor layout missing');
assert.ok(styles.includes('.contact-layout'),'Contact layout missing');

const officialSources=JSON.parse(fs.readFileSync('data/official-sources.json','utf8')).sources;
assert.ok(officialSources.length>=2,'Must maintain a list of official citation sources');
const ids=new Set();
for(const pub of officialSources){
  assert.ok(pub.id && pub.title && pub.year,'Official source metadata is incomplete');
  assert.ok(!ids.has(pub.id),'Duplicate official source id: '+pub.id);
  ids.add(pub.id);
  assert.ok(app.includes("id:'"+pub.id+"'"),'Citation source missing from website: '+pub.id);
  assert.ok(Array.isArray(pub.languages) && pub.languages.length,'No survey languages on '+pub.id);
  for(const lang of pub.languages){
    assert.ok(['English','Italian','Japanese'].includes(lang),'Unexpected survey language: '+lang);
  }
}
assert.ok(app.includes('languageBadges(item)'),'Publication language badges missing');
assert.ok(app.includes('i.languages||[]'),'Publication language search missing');
assert.ok(app.includes("ids.join('|')"),'Live citation OR query for all official studies missing');
const synchronizer=fs.readFileSync('scripts/sync_publications.py','utf8');
assert.ok(synchronizer.includes('official-sources.json'),'Automated citation sync must read curated sources');
assert.ok(synchronizer.includes("join(ids)") || synchronizer.includes("'|'.join(ids)"),'Automated citation sync must query all sources');
assert.ok(styles.includes('.pub-language'),'Language styling missing');

assert.ok(!html.includes('file:///'),'Local Mac link must never be deployed');
assert.ok(html.includes('src="assets/fss-logo-footer.svg"'),'Footer must use its dark-background logo');
assert.ok(html.includes('src="assets/fss-logo.png"'),'Original header logo must remain unchanged');
assert.ok(exists('assets/fss-logo-footer.svg'),'Missing footer-specific logo');
const footerLogo=fs.readFileSync('assets/fss-logo-footer.svg','utf8');
assert.ok(footerLogo.includes('id="white-letters"') && footerLogo.includes('id="blue-dots"'),'Footer logo must preserve blue dots and recolor lettering');


assert.ok(app.includes("const CONSENT_KEY='fss-optional-metrics-consent-v1'"),'Consent storage key missing');
assert.ok(app.includes("function metricsAllowed()"),'Metric consent gate missing');
assert.ok(app.includes("if(!metricsAllowed())return;"),'Badge script consent guard missing');
assert.ok(app.includes("else if(route==='privacy')html=privacyPage()"),'Privacy page route missing');
assert.ok(html.includes('href="#/privacy"'),'Footer privacy link missing');
assert.ok(html.includes('data-open-consent'),'Footer privacy settings link missing');
assert.ok(styles.includes('.fss-consent-actions'),'Consent controls styling missing');
assert.ok(app.includes("metricsConsent='unset'"),'Unknown consent must default to opt-out');


assert.ok(styles.includes('/* LOGO VISIBILITY AUDIT:'),'Header image cropping fix missing');
assert.ok(styles.includes('aspect-ratio:667 / 494'),'Logo native aspect ratio missing');
assert.ok(styles.includes('.brand-image img{\n  display:block;\n  width:100%;\n  height:100%;\n  object-fit:contain'),'Logo must scale without cropping');
assert.ok(styles.includes('@media(max-width:340px)'),'Compact 320px iPhone support missing');
assert.ok(hrefs[0].startsWith('styles.css?v='),'Mobile layout stylesheet must have a cache-busting version');


// Homepage smile geometry and institutional link regression tests.
const motion=fs.readFileSync('motion.js','utf8');
assert.ok(motion.includes('Math.sin(a)*20+8'),'Smile mouth must remain raised within face outline');
assert.ok(app.includes("url:'https://en.juntendo.ac.jp/'"),'Juntendo should link to its English website');


assert.ok(!app.includes('No sign-in. No data collection.'),'Avoid unqualified privacy claim');
assert.ok(!app.includes('an automatically updated index'),'Do not promise unsynchronized citation index');
assert.ok(app.includes("metricsConsent==='rejected'?'Disabled':'Not yet selected'"),'Privacy choice should distinguish unset and rejected');
assert.ok(app.includes('OpenAlex can therefore receive normal request information'),'Privacy page should disclose live OpenAlex requests');
assert.ok(html.includes('https://jordyschol.github.io/FSS/assets/fss-logo.png'),'Social preview image should use an absolute URL');


assert.ok(styles.includes('/* HERO SYMBOL SCALE: 1.5x larger'),'Hero symbol scale rule missing');
assert.ok(styles.includes('width:min(390px,calc(100% - 24px))'),'Desktop hero symbol must be 1.5x');
assert.ok(styles.includes('width:min(345px,calc(100% - 14px))'),'Mobile symbol scaling rule missing');
assert.ok(hrefs[0].startsWith('styles.css?v='),'Hero animation styling should have a cache-busting version');
const snapshot=fs.readFileSync('data/literature.js','utf8');
assert.ok(snapshot.includes('window.FSS_LITERATURE'),'Citation snapshot must contain a literature assignment');
const syncSource=fs.readFileSync('scripts/sync_publications.py','utf8');
assert.ok(syncSource.includes("for page in range(MAX_PAGES if API_KEY else 1)"),'Keyless daily citation refresh must remain available');
assert.ok(syncSource.includes("'syncMode': 'keyed' if API_KEY else 'keyless_first_page'"),'Citation snapshot should expose sync mode');


assert.ok(motion.includes('const cursor={x:220,y:160'),'Hero cursor spring state missing');
assert.ok(motion.includes('cursor.mix+=((cursor.active?1:0)-cursor.mix)*.075'),'Cursor follow should smoothly enter and exit');
assert.ok(motion.includes('Math.min(90,distance*.46)'),'Cursor attraction must be capped');
assert.ok(motion.includes('const swirl=cursor.mix*influence'),'Slightly chaotic dot drift missing');
assert.ok(motion.includes("const canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches"),'Mouse effects must not run on touch-only devices');
assert.ok(html.includes('motion.js?v=20261215-cursor-follow'),'Missing new hero animation version');


assert.ok(app.includes('function printableSurveyLink()'),'Missing printable PDF shortcut');
for(const name of ['FSS-English-1.0-2026.pdf','FSS-Italian-1.0-2026.pdf','FSS-Japanese-1.0-2026.pdf']){
  assert.ok(app.includes(name),'Missing matching printable PDF path: '+name);
  assert.ok(exists('assets/questionnaires/'+name),'Printable PDF file unavailable: '+name);
}
assert.ok(app.includes('${printableSurveyLink()}'),'Survey header must display printable PDF link');
assert.ok(styles.includes('.survey-tools'),'Survey printable PDF layout missing');
assert.ok(styles.includes('.survey-printable'),'Survey printable PDF styling missing');
assert.ok(srcs.some(src=>src.startsWith('app.js?v=')),'Website JavaScript must have a cache-busting version');
assert.ok(app.includes('Make forgetting the spine <span class="blue">part of the conversation.</span>'),'Researchers headline wording missing');


assert.ok(app.includes("domainCard('01','Everyday awareness'"),'General activities domain missing');
assert.ok(app.includes("domainCard('02','Movement & household activities'"),'Movement/household domain missing');
assert.ok(app.includes("domainCard('03','Lifting & carrying'"),'Carrying/lifting domain missing');
assert.ok(app.includes("domainCard('04','Social life & activities'"),'Social activities domain missing');
assert.ok(styles.includes('.domain-grid{display:grid;grid-template-columns:repeat(4'),'Four-domain responsive card styling missing');
assert.ok(app.includes('class="domain-cta"'),'One shared questionnaire link missing');

console.log('FSS static site checks passed.');
