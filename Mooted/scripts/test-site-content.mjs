import assert from 'node:assert/strict';
import fs from 'node:fs';
import {buildSiteContent,parsePageMarkdown} from './build-site-content.mjs';
const example=parsePageMarkdown('# A fresh title\n\nWrite freely: "hello", it’s easy.\n\n## First section\n\nOne paragraph.\n\nAnother paragraph.\n\n## FAQ: Can I edit this?\n\nYes.');
assert.equal(example.title,'A fresh title');
assert.equal(example.intro,'Write freely: "hello", it’s easy.');
assert.equal(example.sections[0][1],'One paragraph.\n\nAnother paragraph.');
assert.deepEqual(example.guides,[['Can I edit this?','Yes.']]);
assert.throws(()=>parsePageMarkdown('Missing title'),/begin with/);
const pages=buildSiteContent();
for(const page of Object.values(pages)){assert.ok(page.title);assert.ok(page.intro);assert.ok(page.sections.length)}
for(const file of ['footer','download','account-pages'])assert.ok(Object.keys(JSON.parse(fs.readFileSync('content/'+file+'.json','utf8'))).length);
const before=fs.readFileSync('src/generated/site-content.js','utf8');
buildSiteContent();assert.equal(fs.readFileSync('src/generated/site-content.js','utf8'),before,'Generation is stable');
console.log('Editable content checks passed: Markdown headings, paragraphs, FAQs, validation, page coverage and stable generation.');
