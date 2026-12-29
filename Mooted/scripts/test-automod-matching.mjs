import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

// AutoMod keywords are written by community managers and run against every message on the server's only thread.
// They must match in linear time (no regular expression built from the keyword) and keep the documented meaning of *.
const source=fs.readFileSync(new URL('../server.js',import.meta.url),'utf8');
const matcher=source.slice(source.indexOf('const automodLineBreak='),source.indexOf('const hydrateAutomodRule='));
assert.ok(matcher.includes('const automodMatch='),'AutoMod matcher found in server.js');
assert.ok(!/new RegExp\([^)]*(value|keyword|pattern|escaped)/.test(matcher.replace(/const automodLineBreak=[^\n]*/,'')),'Keywords are never compiled to a regular expression');
const automodMatch=vm.runInNewContext(matcher+'\nautomodMatch',{});
const hit=(content,keyword)=>automodMatch(content,[keyword]);

// Whole words by default.
assert.equal(hit('this is bad!','bad'),true);
assert.equal(hit('BAD','bad'),true,'Matching ignores case');
assert.equal(hit('badge','bad'),false,'A keyword does not match inside a longer word');
assert.equal(hit('forbad','bad'),false);
assert.equal(hit('bad1','bad'),false,'Digits count as word characters');
assert.equal(hit('so-bad.','bad'),true,'Punctuation is a word boundary');
assert.equal(hit('i like c++ a lot','c++'),true,'Special characters are literal');
assert.equal(hit('axb','a.b'),false,'A dot is a literal dot, not a wildcard');
// Wildcards.
assert.equal(hit('badge','bad*'),true,'A trailing * matches word endings');
assert.equal(hit('forbad','*bad'),true,'A leading * matches word beginnings');
assert.equal(hit('forbadge','*bad'),false);
assert.equal(hit('forbadge','*bad*'),true);
assert.equal(hit('free cheap nitro','free*nitro'),true,'An inner * spans other words');
assert.equal(hit('nitro free','free*nitro'),false,'Parts must appear in order');
assert.equal(hit('free\nnitro','free*nitro'),false,'* does not cross a line break');
assert.equal(hit('xfree nitro','free*nitro'),false);
assert.equal(hit('free nitros','free*nitro'),false);
assert.equal(hit('aXbXc','a*b*c'),true);
assert.equal(hit('ab','a*a*b'),false,'Each part needs its own text');
assert.equal(hit('',''),false);
assert.equal(automodMatch('hello',['', '   ']),false,'Empty keywords never match');
assert.equal(automodMatch('one two',['zzz','two']),true,'Any keyword in the list can match');

// Same answers as the previous regular-expression implementation on inputs small enough for it to be safe.
const previous=(content,keyword)=>{const escaped=String(keyword||'').trim().replace(/[.+?^${}()|[\]\\]/g,'\\$&').replace(/\*/g,'.*');return escaped?new RegExp(`(^|[^a-z0-9])${escaped}(?=$|[^a-z0-9])`,'i').test(content):false};
let seed=20261123;const random=limit=>{seed=(seed*1103515245+12345)&0x7fffffff;return seed%limit};
const pick=(alphabet,length)=>Array.from({length},()=>alphabet[random(alphabet.length)]).join('');
for(let round=0;round<60000;round++){
  const keyword=pick(['a','b','ab','*','*',' ','.','-','1'],1+random(5)),content=pick(['a','b','A','ab',' ','\n','.','-','1','x'],random(12));
  assert.equal(hit(content,keyword),previous(content,keyword),`Same result as before for keyword ${JSON.stringify(keyword)} on ${JSON.stringify(content)}`);
}

// The patterns that used to freeze the server now return at once.
const timed=(content,keywords)=>{const start=performance.now();automodMatch(content,keywords);return performance.now()-start};
assert.ok(timed('a'.repeat(4000),['a*a*a*a*a*a*a*a*a*a*b'])<200,'Ten wildcards against a long message');
assert.ok(timed('a'.repeat(4000),['a*'.repeat(29)+'b'])<200,'The longest possible wildcard keyword');
assert.ok(timed('a '.repeat(2000),['*a*a*a*a*a*a*a*a*a*a*a*a*a*a*a*a*a*a*a*a*a*a*a*a*a*a*a*a*b'])<200);
assert.ok(timed('ab'.repeat(2000),Array.from({length:1000},(_value,index)=>'ab*'.repeat(19)+index))<2000,'A full rule of wildcard keywords stays cheap');
console.log('AutoMod keyword matching is linear-time and unchanged in meaning.');
