// Folders for direct messages: [{id,name,chats:[conversation id]}]. A chat is in one folder at most; the rest are "other chats".
export const MAX_DM_FOLDERS=25,DM_FOLDER_NAME=40;

export function normaliseDmFolders(value,known){
 const allowed=known&&new Set([...known].map(Number)),used=new Set(),ids=new Set(),folders=[];
 for(const item of Array.isArray(value)?value:[]){
  if(folders.length===MAX_DM_FOLDERS)break;
  const id=String(item?.id||'');if(!/^[a-z0-9-]{1,40}$/i.test(id)||ids.has(id))continue;ids.add(id);
  const chats=[];for(const raw of Array.isArray(item.chats)?item.chats:[]){const chat=Number(raw);if(!Number.isSafeInteger(chat)||chat<1||used.has(chat)||allowed&&!allowed.has(chat))continue;used.add(chat);chats.push(chat)}
  folders.push({id,name:(typeof item.name==='string'?item.name:'').replace(/\s+/g,' ').trim().slice(0,DM_FOLDER_NAME)||'New folder',chats});
 }
 return folders;
}

export const dmFolderOf=(folders,chat)=>folders.find(folder=>folder.chats.includes(Number(chat)))||null;

// An empty folder id takes the chat out of its folder.
export function moveChat(folders,chat,folderId){
 const id=Number(chat),from=dmFolderOf(folders,id);if((from?.id||'')===(folderId||''))return folders;
 return folders.map(folder=>folder===from?{...folder,chats:folder.chats.filter(one=>one!==id)}:folder.id===folderId?{...folder,chats:[...folder.chats,id]}:folder);
}

// Adds a folder, or changes the one with the same id. Its chats leave whichever folder they were in.
export function saveDmFolder(folders,{id,name,chats}){
 const taken=new Set(chats.map(Number)),others=folders.map(folder=>folder.id===id?{id,name,chats:[...taken]}:{...folder,chats:folder.chats.filter(chat=>!taken.has(chat))});
 return folders.some(folder=>folder.id===id)?others:[...others,{id,name,chats:[...taken]}];
}

export function moveDmFolder(folders,id,index){
 const from=folders.findIndex(folder=>folder.id===id);if(from<0||index<0||index>=folders.length||index===from)return folders;
 const next=[...folders];next.splice(index,0,...next.splice(from,1));return next;
}
