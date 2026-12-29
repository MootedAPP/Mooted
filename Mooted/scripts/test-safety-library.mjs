import assert from 'node:assert/strict';
import fs from 'node:fs';
import {findSafetyGuides,guidesIn,safetyGuidePath,safetyGuides,safetyPage,safetyTitle,safetyTopics} from '../src/safety-content.js';
import {safetyPictures} from '../src/safety-media.js';

const objects=fs.readFileSync('src/safety-objects.jsx','utf8'),paths=safetyGuides.map(safetyGuidePath);
assert.equal(new Set(paths).size,safetyGuides.length);
for(const topic of safetyTopics)assert.ok(guidesIn(topic).length>=2&&topic.from&&topic.to&&objects.includes(topic.id),topic.id);
for(const guide of safetyGuides){
  assert.ok(guide.title&&guide.description&&guide.sections.length>=4,guide.slug);
  assert.ok(safetyTopics.some(topic=>topic.id===guide.topic),guide.slug);
  assert.equal(safetyPage(safetyGuidePath(guide)).guide,guide);
  for(const [,href] of guide.sections.flat().join('\n').matchAll(/\]\((\/safety[^)]*)\)/g))assert.ok(paths.includes(href),href);
}
for(const card of safetyPictures){
  const guide=safetyGuides.find(item=>item.slug===card.slug);
  assert.ok(guide?.sections[card.section],card.slug);
  assert.ok(fs.existsSync('public'+card.src),card.src);
}
// The link in the official account's messages has to keep working.
assert.ok(paths.includes('/safety/account-security/secure-your-account'));
assert.equal(findSafetyGuides('').length,safetyGuides.length);
assert.equal(findSafetyGuides('raid')[0].slug,'stop-a-raid');
assert.equal(findSafetyGuides('unfindable-search-term').length,0);
const page=fs.readFileSync('src/safety-library.jsx','utf8');
for(const [,href] of page.matchAll(/'(\/safety\/[\w-]+\/[\w-]+)'/g))assert.ok(paths.includes(href),href);
for(const path of ['/safety/not-a-topic','/safety/privacy/not-a-guide','/safety/privacy/stop-a-raid','/safety/moderation/stop-a-raid/extra'])assert.ok(safetyPage(path).missing,path);
assert.ok(!safetyPage('/safety').missing&&!safetyPage('/safety/').missing);
assert.equal(safetyTitle('/safety'),'Safety Library | Mooted');
console.log(`${safetyTopics.length} topics and ${safetyGuides.length} guides pass.`);
