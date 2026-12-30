// Every staff action that asks for a reason must name the quick reasons that fit it, so gifts never offer "Hate speech".
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {staffReasons,moderationReasons} from '../src/staff-reasons.js';

const read=name=>fs.readFileSync(new URL('../src/'+name,import.meta.url),'utf8');
let asked=0;
for(const name of fs.readdirSync(new URL('../src/',import.meta.url)).filter(file=>/^staff-.*\.jsx$/.test(file)))for(const match of read(name).matchAll(/askReason:(?:true|'optional')(.{0,14})/g)){asked++;assert.ok(match[1].startsWith(',reasons:'),`${name}: an action asks for a reason without saying which quick reasons fit`)}
assert.ok(asked>=7);
for(const [name,list] of Object.entries(staffReasons)){assert.ok(list.length);assert.equal(new Set(list).size,list.length,name)}
for(const reason of staffReasons.gift)assert.ok(!staffReasons.rules.includes(reason));
for(const action of ['clear','unrestrict','unrestrictMessaging','unrestrictCommunities'])assert.equal(moderationReasons(action),'lift');
for(const action of ['ban','suspend','restrictMessaging','restrictCommunities'])assert.equal(moderationReasons(action),'rules');
assert.match(read('staff-shared.jsx'),/staffReasons\[action\.reasons\]&&/);
console.log('Staff quick reasons fit their action.');
