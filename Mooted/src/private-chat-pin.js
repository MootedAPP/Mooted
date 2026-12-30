// Which chats this device knows to be private. Places that send a message without opening the chat check here first, so
// readable text for a private chat never leaves the device.
const pinKey=(account,id)=>`mooted-private:${account}:chat:${id}`;
export const privatePin={
 has:(account,id)=>{try{return localStorage.getItem(pinKey(account,id))==='1'}catch{return false}},
 set:(account,id)=>{try{localStorage.setItem(pinKey(account,id),'1')}catch{}},
 clear:(account,id)=>{try{localStorage.removeItem(pinKey(account,id))}catch{}},
};
export function refusePrivateChat(id){
 let known=false;
 try{for(let index=0;index<localStorage.length;index++)if(localStorage.key(index).startsWith('mooted-private:')&&localStorage.key(index).endsWith(':chat:'+id)){known=true;break}}catch{}
 if(known)throw Error('This is a private chat. Open it to send a message.');
}
