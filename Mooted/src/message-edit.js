export async function saveMessageEdit(url,content,fetcher=fetch){
 const response=await fetcher(url,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({content})});
 if(!response.ok){const data=await response.json().catch(()=>({}));throw Error(data.error||'Could not save your message. Please try again.')}
}
export function messageEditKey(event,{save,cancel,busy=false}){
 if(event.isComposing||event.nativeEvent?.isComposing||event.keyCode===229)return;
 if(event.key==='Escape'){event.preventDefault();event.stopPropagation();if(!busy)cancel()}
 if(event.key==='Enter'&&!event.shiftKey){event.preventDefault();event.stopPropagation();if(!busy)save()}
}
