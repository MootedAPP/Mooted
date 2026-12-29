// Reactions from bots: names and custom emojis become the real emoji, nonsense is refused, and old broken ones are repaired.
import assert from 'node:assert/strict';
import Database from 'better-sqlite3';
import {reactionEmojiName,repairNamedReactions,resolveReactionEmoji} from '../src/reaction-emoji.js';

const emojis=[{communityId:7,name:'party_cat'},{communityId:7,name:'sob2'},{communityId:9,name:'far_cat'}],find=(name,id)=>emojis.find(item=>item.name===name.toLowerCase()&&item.communityId===(id||7)),to=value=>resolveReactionEmoji(value,find);
for(const [sent,saved] of [['😭','😭'],[':sob:','😭'],['sob','😭'],[':SOB:','😭'],[':thumbsup:','👍'],['+1','👍'],[':-1:','👎'],[':white_check_mark:','✅'],[':x:','❌'],[':fire:','🔥'],[':joy:','😂'],[':one:','1️⃣'],[':flag_gb:','🇬🇧'],[':regional_indicator_a:','🇦'],[':red_circle:','🔴'],[':loudly_crying_face:','😭'],[':rocket:','🚀'],[':fox:','🦊'],[':wolf:','🐺'],[':pizza:','🍕'],[':cookie:','🍪'],[':house:','🏠'],[':e-mail:','📧'],[':arrow_left:','⬅️'],[':heart:','❤️'],['❤','❤️'],['👍🏽','👍🏽'],['🇬🇧','🇬🇧'],['1️⃣','1️⃣'],['👨‍👩‍👧','👨‍👩‍👧'],
 [':party_cat:',':7_party_cat:'],['party_cat',':7_party_cat:'],['Party_Cat',':7_party_cat:'],[':7_party_cat:',':7_party_cat:'],['<:party_cat:123>',':7_party_cat:'],['<a:party_cat:123>',':7_party_cat:'],['party_cat:123',':7_party_cat:'],[':9_far_cat:',':9_far_cat:']])assert.equal(to(sent),saved,sent);
for(const bad of ['','hello there',':not_a_real_emoji:',':7_missing:',':far_cat:','😭😭','a','<script>','x'.repeat(60)])assert.equal(to(bad),'',bad);
assert.equal(reactionEmojiName(':7_party_cat:'),'party_cat');assert.equal(reactionEmojiName('😭'),'sob');assert.equal(reactionEmojiName('👍'),'thumbsup');assert.equal(reactionEmojiName('❤️'),'heart');assert.equal(reactionEmojiName('🦊'),'fox');

const db=new Database(':memory:');
db.exec(`CREATE TABLE community_channels(id INTEGER PRIMARY KEY,community_id INTEGER);CREATE TABLE community_messages(id INTEGER PRIMARY KEY,channel_id INTEGER);
CREATE TABLE community_message_reactions(message_id INTEGER,user_id INTEGER,emoji TEXT,PRIMARY KEY(message_id,user_id,emoji));CREATE TABLE community_expressions(community_id INTEGER,name TEXT,kind TEXT);
CREATE TABLE bot_events(id INTEGER PRIMARY KEY AUTOINCREMENT,type TEXT);CREATE TRIGGER gone AFTER DELETE ON community_message_reactions BEGIN INSERT INTO bot_events(type) VALUES('MESSAGE_REACTION_REMOVE'); END;
INSERT INTO community_channels VALUES(1,7);INSERT INTO community_messages VALUES(1,1);INSERT INTO community_expressions VALUES(7,'party_cat','emoji'),(7,'sticky','sticker');`);
const add=db.prepare('INSERT INTO community_message_reactions VALUES(1,?,?)');for(const [user,emoji] of [[1,':sob:'],[2,':sob:'],[2,'😭'],[1,':party_cat:'],[3,':7_party_cat:'],[3,':gone_forever:'],[4,'👍']])add.run(user,emoji);
assert.equal(repairNamedReactions(db),3);
assert.deepEqual(db.prepare('SELECT user_id AS u,emoji AS e FROM community_message_reactions ORDER BY u,e').all().map(row=>row.u+row.e).sort(),['1:7_party_cat:','1😭','2😭','3:7_party_cat:','3:gone_forever:','4👍'].sort(),'names become emojis, doubles merge, the rest is left alone');
assert.equal(db.prepare('SELECT COUNT(*) AS n FROM bot_events').get().n,0,'bots do not hear about the repair');assert.equal(repairNamedReactions(db),0);
console.log('Bot reactions passed.');
