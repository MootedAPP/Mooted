// Folders in the server list, up to three deep. The layout is a list of {type:'server',id} and
// {type:'folder',id,name,color,icon,showIcon,collapsed,items,serverIds}. A folder's items are servers and folders again;
// serverIds is every server anywhere in it, in order. Every joined server appears exactly once.
export const FOLDER_ICONS=['folder','star','heart','gamepad','music','book','code','coffee'];
export const MAX_FOLDER_DEPTH=3;
const newId=()=>globalThis.crypto?.randomUUID?.()||`f${Date.now().toString(36)}${Math.random().toString(36).slice(2,8)}`;
const server=id=>({type:'server',id:String(id)});
// Folders saved before sub folders existed only have serverIds.
const itemsOf=folder=>Array.isArray(folder.items)?folder.items:(Array.isArray(folder.serverIds)?folder.serverIds:[]).map(server);
export const flatOrder=layout=>layout.flatMap(item=>item.type==='folder'?flatOrder(itemsOf(item)):[item.id]);
const withItems=(folder,items)=>({...folder,items,serverIds:flatOrder(items)});
export const newFolder=serverIds=>withItems({type:'folder',id:newId(),name:'',color:'',icon:'folder',showIcon:false,collapsed:false},serverIds.map(server));

export function normaliseFolders(layout,serverIds){
 const allowed=new Set(serverIds.map(String)),seen=new Set(),folders=new Set();
 const read=(items,depth)=>{
  const result=[];
  for(const item of (Array.isArray(items)?items:[]).slice(0,1000)){
   if(!item||typeof item!=='object')continue;
   if(item.type==='server'){const id=String(item.id);if(allowed.has(id)&&!seen.has(id)){seen.add(id);result.push(server(id))}continue}
   if(item.type!=='folder')continue;
   const id=String(item.id||'').slice(0,80);if(!id||folders.has(id))continue;folders.add(id);
   const inside=read(itemsOf(item),depth+1);if(!inside.length)continue;
   // Deeper than the list can show: the servers move up instead of getting lost.
   if(depth>MAX_FOLDER_DEPTH){result.push(...inside);continue}
   result.push(withItems({type:'folder',id,name:String(item.name||'').trim().slice(0,60),color:/^#[\da-f]{6}$/i.test(item.color||'')?item.color.toLowerCase():'',icon:FOLDER_ICONS.includes(item.icon)?item.icon:'folder',showIcon:Boolean(item.showIcon),collapsed:Boolean(item.collapsed)},inside));
  }
  return result;
 };
 const result=read(layout,1);
 for(const id of allowed)if(!seen.has(id))result.push(server(id));
 return result;
}

const matches=(item,wanted)=>item.type===wanted.type&&item.id===String(wanted.id);
// The folders around an item, outermost first, or null when it is not in the list.
function pathTo(layout,wanted,path=[]){
 for(const item of layout){
  if(matches(item,wanted))return path;
  if(item.type==='folder'){const found=pathTo(itemsOf(item),wanted,[...path,item]);if(found)return found}
 }
 return null;
}
const find=(layout,wanted)=>{for(const item of layout){if(matches(item,wanted))return item;const inner=item.type==='folder'&&find(itemsOf(item),wanted);if(inner)return inner}return null};
const levels=item=>item.type==='folder'?1+Math.max(0,...itemsOf(item).map(levels)):0;
// Runs change on every item, at every level. It returns what takes the item's place; folders left empty go away.
const rebuild=(layout,change)=>layout.flatMap(item=>change(item).flatMap(one=>{
 if(one.type!=='folder'||one.fresh)return one.fresh?[one.fresh]:[one];
 const items=rebuild(itemsOf(one),change);return items.length?[withItems(one,items)]:[];
}));

export const allFolders=(layout,path=[])=>layout.flatMap(item=>item.type==='folder'?[{folder:item,path},...allFolders(itemsOf(item),[...path,item])]:[]);
export const folderOf=(layout,serverId)=>pathTo(layout,{type:'server',id:serverId})?.at(-1);
export const parentOf=(layout,item)=>pathTo(layout,item)?.at(-1);
export const changeFolder=(layout,id,change)=>rebuild(layout,item=>item.type==='folder'&&item.id===id?[{...item,...change(item)}]:[item]);
// Whether an item may go into a folder (or, for a server, onto another server to make a new folder) without getting too deep.
export function fitsInside(layout,source,target){
 const moving=find(layout,source),path=pathTo(layout,target);if(!moving||!path||matches(moving,target))return false;
 if(path.some(folder=>matches(folder,source)))return false;
 return (target.type==='folder'||source.type==='server')&&path.length+1+levels(moving)<=MAX_FOLDER_DEPTH;
}

// source and target: {type,id}. mode: before, after, inside or first. Nothing changes when the move makes no sense.
export function moveItem(layout,source,target,mode){
 if(!source||!target||matches(source,target))return layout;
 const moving=find(layout,source),path=pathTo(layout,target);if(!moving||!path||path.some(folder=>matches(folder,source)))return layout;
 const into=mode==='inside'||mode==='first';
 if(into?!fitsInside(layout,source,target):path.length+levels(moving)>MAX_FOLDER_DEPTH)return layout;
 const placed={fresh:moving};
 const next=rebuild(layout,item=>{
  if(matches(item,source))return [];
  if(!matches(item,target))return [item];
  if(mode==='before')return [placed,item];
  if(mode==='after')return [item,placed];
  if(item.type==='server')return [{fresh:newFolder([item.id,moving.id])}];
  const others=itemsOf(item);return [{...item,items:mode==='first'?[placed,...others]:[...others,placed]}];
 });
 return JSON.stringify(next)===JSON.stringify(rebuild(layout,item=>[item]))?layout:next;
}
// One level out: into the folder around this one, or into the list itself.
export const takeOut=(layout,item)=>{const own=parentOf(layout,item);return own?moveItem(layout,item,{type:'folder',id:own.id},'after'):layout};
export const removeFromFolder=(layout,id)=>takeOut(layout,server(id));
export const canWrap=(layout,item)=>{const moving=find(layout,item),path=pathTo(layout,item);return Boolean(moving&&path)&&path.length+1+levels(moving)<=MAX_FOLDER_DEPTH&&(!path.length||itemsOf(path.at(-1)).length>1)};
// A new folder around a server or folder, right where it is.
export const wrapItem=(layout,item)=>canWrap(layout,item)?rebuild(layout,one=>matches(one,item)?[{fresh:withItems(newFolder([]),[one])}]:[one]):layout;
export const wrapInFolder=(layout,id)=>wrapItem(layout,server(id));
export const dissolveFolder=(layout,id)=>rebuild(layout,item=>item.type==='folder'&&item.id===id?itemsOf(item):[item]);
