// Categories can hold other categories, one level deep. Used by the server (checks, permissions) and the app (list, menus).

/** Top-level categories in order, each with its `children`. One whose parent the viewer cannot see stands on its own. */
export function categoryTree(categories=[]){
 const items=categories.map(category=>({...category,parent:null,children:[]})),byId=new Map(items.map(item=>[String(item.id),item]));
 for(const item of items){const parent=item.parentId==null?null:byId.get(String(item.parentId));if(parent&&parent!==item&&parent.parentId==null){item.parent=parent;parent.children.push(item)}}
 return items.filter(item=>!item.parent);
}
/** Every category in the order it is shown, with a label that names the one around it. */
export const categoryOptions=categories=>categoryTree(categories).flatMap(item=>[{id:item.id,label:item.name},...item.children.map(child=>({id:child.id,label:`${item.name} › ${child.name}`}))]);

/** A category's channels and the categories inside it, in the order they are shown: pinned channels, then the shared order. */
export function categoryItems(channels,children){
 const items=[...channels.map(channel=>({key:'channel-'+channel.id,channel,place:channel.pinned?-Infinity:channel.position,rank:channel.position})),...children.map(category=>({key:'category-'+category.id,category,place:category.innerPosition??Infinity,rank:category.position}))];
 return items.sort((a,b)=>a.place===b.place?Number(Boolean(a.category))-Number(Boolean(b.category))||a.rank-b.rank:a.place-b.place);
}

/** Why `id` (null for a new category) cannot go inside `parentId`, or '' when it can. */
export function nestingProblem(db,communityId,id,parentId){
 if(parentId===null)return '';
 const parent=Number.isSafeInteger(parentId)&&db.prepare('SELECT id,parent_id FROM community_categories WHERE id=? AND community_id=?').get(parentId,communityId);
 if(!parent)return 'Choose a category in this server.';
 if(parent.id===id)return 'A category cannot go inside itself.';
 if(parent.parent_id!==null)return 'Categories can only go one level deep.';
 if(id&&db.prepare('SELECT 1 FROM community_categories WHERE parent_id=?').get(id))return 'This category has categories inside it. Move those out first.';
 return '';
}
/** Saves the shared order of a category's channels and inner categories. `keys` may bring in ones from elsewhere. Returns an error or ''. */
export function arrangeCategory(db,category,keys){
 if(category.parent_id!==null)return 'Categories can only go one level deep.';
 if(!Array.isArray(keys)||!keys.length||keys.length>600||new Set(keys).size!==keys.length)return 'Invalid channel order.';
 const items=keys.map(key=>{const [,kind,id]=/^(channel|category)-(\d{1,15})$/.exec(key)||[];return {key,kind,id:Number(id)}}),channels=new Set(),known=db.prepare('SELECT 1 FROM community_channels WHERE id=? AND community_id=?');
 for(const {kind,id} of items){
  if(!kind||kind==='channel'&&!known.get(id,category.community_id))return 'Invalid channel order.';
  if(kind==='category'){const problem=nestingProblem(db,category.community_id,id,category.id)||(db.prepare('SELECT 1 FROM community_categories WHERE id=? AND community_id=?').get(id,category.community_id)?'':'Invalid channel order.');if(problem)return problem}else channels.add(id);
 }
 // What the sender cannot see stays right after the item it followed.
 const current=categoryItems(db.prepare('SELECT id,position FROM community_channels WHERE category_id=? ORDER BY position,id').all(category.id),db.prepare('SELECT id,position,inner_position AS innerPosition FROM community_categories WHERE parent_id=? ORDER BY position,id').all(category.id)).map(item=>item.key),order=[...keys];
 current.forEach((key,index)=>{if(!order.includes(key))order.splice(index?order.indexOf(current[index-1])+1:0,0,key)});
 db.transaction(()=>order.forEach((key,index)=>{const id=Number(key.split('-')[1]);if(key.startsWith('channel-'))db.prepare('UPDATE community_channels SET category_id=?,position=? WHERE id=?').run(category.id,index,id);else db.prepare('UPDATE community_categories SET parent_id=?,inner_position=? WHERE id=?').run(category.id,index,id)}))();
 return '';
}
/** Runs a write that renumbers channels, then puts every inner category back after the channel it followed. */
export const keepInnerPlaces=(db,communityId,write)=>db.transaction(()=>{
 const inner=db.prepare('SELECT id,parent_id,inner_position FROM community_categories WHERE community_id=? AND parent_id IS NOT NULL AND inner_position IS NOT NULL ORDER BY inner_position,id').all(communityId)
  .map(row=>({...row,after:db.prepare('SELECT id FROM community_channels WHERE category_id=? AND position<=? ORDER BY position DESC,id DESC').pluck().all(row.parent_id,row.inner_position)}));
 const result=write();
 inner.forEach((row,index)=>{const at=db.prepare('SELECT position FROM community_channels WHERE id=? AND category_id=?').pluck(),anchor=row.after.find(id=>at.get(id,row.parent_id)!==undefined),place=anchor===undefined?-1:at.get(anchor,row.parent_id);db.prepare('UPDATE community_categories SET inner_position=? WHERE id=?').run(place+(index+1)/(inner.length+1),row.id)});
 return result;
})();
/** Makes one category's role and member permissions the same as another's. */
export function copyCategoryPermissions(db,from,to){
 for(const [table,key] of [['community_category_overrides','role_id'],['community_category_member_overrides','user_id']]){
  db.prepare(`DELETE FROM ${table} WHERE category_id=?`).run(to);
  db.prepare(`INSERT INTO ${table}(category_id,${key},allow_json,deny_json) SELECT ?,${key},allow_json,deny_json FROM ${table} WHERE category_id=?`).run(to,from);
 }
}
