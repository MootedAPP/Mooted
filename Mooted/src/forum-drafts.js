// What someone was doing in a forum channel: the post they were writing, the post they had open, their reply and any edit.
// Kept until the page closes, so going to another tab or channel and coming back loses nothing.
const memories=new Map();
export function forumMemory(userId,channelId){
 const key=userId+':'+channelId;
 if(!memories.has(key))memories.set(key,{creating:false,compose:null,openId:null,reply:'',edit:null});
 return memories.get(key);
}
