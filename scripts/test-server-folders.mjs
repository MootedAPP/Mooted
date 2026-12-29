import assert from 'node:assert/strict';
import express from 'express';
import Database from 'better-sqlite3';
import {normaliseFolders,moveItem,removeFromFolder,wrapInFolder,dissolveFolder,flatOrder,folderOf} from '../src/server-folders.js';
import {registerServerFolders} from '../src/server-folders-api.js';
import {roleMenuPosition} from '../src/role-menu-position.js';

const ids=['1','2','3','4'],server=(id,parent)=>({type:'server',id,...(parent?{parent}:{})}),folder=id=>({type:'folder',id});
const start=normaliseFolders([],ids);
const made=moveItem(start,server('1'),server('2'),'inside');assert.deepEqual(made[0].serverIds,['2','1']);const id=made[0].id;
const three=moveItem(made,server('3'),folder(id),'inside');assert.deepEqual(three[0].serverIds,['2','1','3']);
assert.deepEqual(moveItem(three,server('3'),folder(id),'first')[0].serverIds,['3','2','1']);
const sorted=moveItem(three,server('3'),server('2',id),'before');assert.deepEqual(sorted[0].serverIds,['3','2','1']);
const out=removeFromFolder(sorted,'2');assert.deepEqual(out[1],server('2'));assert.deepEqual(folderOf(out,'1').serverIds,['3','1']);
const last=moveItem(out,folder(id),server('4'),'after');assert.equal(last.at(-1).id,id);
assert.equal(moveItem(out,server('2'),folder('gone'),'inside'),out);assert.equal(moveItem(out,folder(id),server('1',id),'after'),out);
const alone=wrapInFolder(start,'4');assert.deepEqual(alone[3].serverIds,['4']);assert.deepEqual(removeFromFolder(alone,'4'),start);
assert.deepEqual(wrapInFolder(three,'1')[0].items.map(item=>item.type),['server','folder','server'],'a new folder is made right where the server is');
assert.deepEqual(dissolveFolder(three,id).slice(0,3),['2','1','3'].map(value=>server(value)));
const dirty=normaliseFolders([{type:'folder',id:'x',color:'url(evil)',icon:'nope',name:'n'.repeat(200),serverIds:['1','1','999']},server('1'),null],ids);
assert.equal(dirty[0].color,'');assert.equal(dirty[0].icon,'folder');assert.equal(dirty[0].name.length,60);assert.deepEqual(dirty[0].serverIds,['1']);
for(const layout of [start,made,three,sorted,out,last,alone,dirty])assert.deepEqual(flatOrder(layout).sort(),ids,'every server appears exactly once');
assert.deepEqual(normaliseFolders(made,['3']),[server('3')],'a folder goes when its servers are left');assert.equal(normaliseFolders(made,[...ids,'5']).at(-1).id,'5');

const db=new Database(':memory:');db.exec('CREATE TABLE users(id INTEGER PRIMARY KEY);CREATE TABLE community_members(user_id,community_id);CREATE TABLE pos(user_id,community_id,position,PRIMARY KEY(user_id,community_id));INSERT INTO users VALUES(1),(2);INSERT INTO community_members VALUES(1,10),(1,11),(1,12)');
const app=express();app.use(express.json());const told=[];
const read=registerServerFolders({app,db,requireUser:(req,res,next)=>{req.user={id:1};next()},saveOrder:db.prepare('INSERT INTO pos VALUES(?,?,?) ON CONFLICT(user_id,community_id) DO UPDATE SET position=excluded.position'),notifyUsers:(...args)=>told.push(args)});
const listener=await new Promise(resolve=>{const s=app.listen(0,'127.0.0.1',()=>resolve(s))});
const put=body=>fetch(`http://127.0.0.1:${listener.address().port}/api/me/server-folders`,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
assert.equal((await put({layout:'no'})).status,400);
const saved=await (await put({layout:[{type:'folder',id:'f',name:'Games',color:'#FF0000',serverIds:['12','99']},server('11')]})).json();
assert.deepEqual(saved.layout.map(item=>item.serverIds||item.id),[['12'],'11','10'],'servers the person is not in are ignored, missing ones are added');
assert.deepEqual(read(1),saved.layout);assert.deepEqual(read(2),[]);assert.equal(told.length,1);
assert.deepEqual(db.prepare('SELECT community_id AS id FROM pos ORDER BY position').all().map(row=>row.id),[12,11,10]);
listener.close();db.close();

// On a profile the role list opens right beside the plus.
const button={left:300,right:320,top:400,bottom:420};
assert.equal(roleMenuPosition(button,4,1400,900,true).left,button.right+8,'right beside the plus');
assert.equal(roleMenuPosition({left:1200,right:1220,top:400,bottom:420},4,1400,900,true).left,1118,'no room beside the plus: below it, towards the right');
assert.deepEqual((({left,width})=>({left,width}))(roleMenuPosition({left:1100,right:1140,top:400,bottom:420},4,1400,900,true)),{left:1148,width:240},'narrower when there is less room on the right');
assert.equal(roleMenuPosition(button,4,1400,900).top,425);
console.log('Server folders and role list placement passed.');
{
 const {allFolders,changeFolder,fitsInside,takeOut,wrapItem,canWrap}=await import('../src/server-folders.js'),all=['1','2','3','4','5'];
 const f=(id,items)=>({type:'folder',id,items}),show=list=>list.map(item=>item.type==='folder'?item.id+'('+show(item.items)+')':item.id).join(' '),base=normaliseFolders([f('a',[server('1'),f('b',[server('2'),server('3')])]),f('c',[server('4')])],all);
 assert.equal(show(base),'a(1 b(2 3)) c(4) 5');assert.deepEqual(base[0].serverIds,['1','2','3'],'a folder knows every server in it');
 assert.deepEqual(normaliseFolders(JSON.parse(JSON.stringify(base)),all),base,'saving and reading changes nothing');
 const moves=[
  [folder('c'),folder('b'),'inside','a(1 b(2 3 c(4))) 5'],[folder('c'),folder('a'),'first','a(c(4) 1 b(2 3)) 5'],[folder('c'),server('2'),'before','a(1 b(c(4) 2 3)) 5'],
  [folder('b'),folder('a'),'before','b(2 3) a(1) c(4) 5'],[folder('b'),folder('c'),'inside','a(1) c(4 b(2 3)) 5'],[folder('b'),folder('a'),'inside',null],
  [folder('a'),folder('b'),'inside',null],[folder('a'),server('3'),'after',null],[folder('a'),folder('a'),'inside',null],[folder('c'),server('5'),'inside',null],
  [server('5'),server('1'),'after','a(1 5 b(2 3)) c(4)'],[server('4'),folder('b'),'inside','a(1 b(2 3 4)) 5'],[server('2'),folder('b'),'after','a(1 b(3) 2) c(4) 5'],[server('1'),folder('a'),'after','a(b(2 3)) 1 c(4) 5'],
 ];
 for(const [from,to,mode,want] of moves){const next=moveItem(base,from,to,mode);if(want===null)assert.equal(next,base,'refused');else{assert.equal(show(next),want);assert.deepEqual(flatOrder(next).sort(),all);assert.deepEqual(normaliseFolders(next,all),next)}}
 const onto=moveItem(base,server('5'),server('3'),'inside');assert.match(show(onto),/^a\(1 b\(2 .+\(3 5\)\)\) c\(4\)$/,'a server dropped on another in a folder makes a sub folder');
 const deep=moveItem(base,folder('c'),folder('b'),'inside');
 assert.equal(fitsInside(deep,server('5'),server('4')),false,'no fourth level');assert.equal(moveItem(deep,server('5'),server('4'),'inside'),deep);assert.equal(fitsInside(deep,server('5'),folder('c')),true);assert.equal(canWrap(deep,server('4')),false);assert.equal(canWrap(deep,folder('a')),false);assert.equal(wrapItem(deep,folder('a')),deep);
 assert.equal(show(takeOut(base,folder('b'))),'a(1) b(2 3) c(4) 5');assert.equal(show(takeOut(deep,server('4'))),'a(1 b(2 3 4)) 5');assert.equal(show(dissolveFolder(base,'a')),'1 b(2 3) c(4) 5');assert.equal(show(dissolveFolder(base,'b')),'a(1 2 3) c(4) 5');
 assert.equal(show(moveItem(normaliseFolders([f('a',[f('b',[server('1')])])],['1','2']),server('1'),server('2'),'after')),'2 1','empty folders go, also around each other');
 const shut=changeFolder(base,'b',()=>({collapsed:true}));assert.equal(allFolders(shut).find(({folder})=>folder.id==='b').folder.collapsed,true);assert.equal(shut[0].collapsed,false);assert.deepEqual(allFolders(base).map(({folder,path})=>[folder.id,path.length]),[['a',0],['b',1],['c',0]]);
 assert.equal(show(normaliseFolders([f('a',[f('b',[f('c',[f('d',[server('1')]),server('2')])])])],['1','2'])),'a(b(c(1 2)))','too deep: servers move up');
 assert.equal(show(normaliseFolders([{type:'folder',id:'old',serverIds:['2','1']}],['1','2'])),'old(2 1)','folders saved before sub folders');
 let nest=server('1');for(let i=0;i<1200;i++)nest=f('n'+i,[nest]);assert.deepEqual(flatOrder(normaliseFolders([nest],['1'])),['1'],'a very deep layout does no harm');
 let mixed=base,seed=7;const next=n=>(seed=seed*48271%2147483647)%n;for(let i=0;i<4000;i++){const things=[...all.map(id=>server(id)),...allFolders(mixed).map(({folder:one})=>folder(one.id))],after=moveItem(mixed,things[next(things.length)],things[next(things.length)],['before','after','inside','first'][next(4)]);assert.deepEqual(flatOrder(after).slice().sort(),all);assert.ok(allFolders(after).every(({path,folder:one})=>path.length<3&&one.items.length));mixed=after}
 console.log('Sub folders passed.');
}
{
 const {moveItem:move}=await import('../src/server-folders.js'),{default:check}=await import('node:assert/strict');
 const one={type:'folder',id:'f',serverIds:['1']},rows=[{type:'server',id:'2'},one,{type:'server',id:'3'}],from={type:'server',id:'1'},ids=list=>list.map(item=>item.type+item.id).join();
 for(const mode of ['before','after'])check.equal(ids(move(rows,from,{type:'folder',id:'f'},mode)),'server2,server1,server3');
 for(const mode of ['inside','first'])check.equal(move(rows,from,{type:'folder',id:'f'},mode),rows);
 check.equal(ids(move(rows,from,{type:'server',id:'3'},'after')),'server2,server3,server1');
 check.equal(ids(move(rows,from,{type:'server',id:'2'},'before')),'server1,server2,server3');
 check.equal(ids(move([one],from,{type:'folder',id:'f'},'after')),'server1');
 console.log('Dragging the last server out deletes its folder.');
}
