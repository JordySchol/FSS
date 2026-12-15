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
assert.ok(!html.includes('file:///'),'Local Mac link must never be deployed');
console.log('FSS static site checks passed.');
