// Server settings > Stickers. Shares the look and the server routes of the Emoji page.
import React from 'react';
import {Pencil,Search,Trash2,Upload,X} from 'lucide-react';
import {emojiFileName} from './emoji-drop.js';
import {useLiveEffect} from './live-updates.js';
import {STICKER_LIMIT} from './stickers.js';

const TYPES=['image/png','image/jpeg','image/gif','image/webp'];
const cleanName=value=>value.toLowerCase().replace(/[^a-z0-9_]/g,'_').slice(0,32);

export function CommunityStickerPanel({detail}){
 const base=`/api/communities/${detail.community.id}/expressions`;
 const [stickers,setStickers]=React.useState(null),[search,setSearch]=React.useState(''),[file,setFile]=React.useState(null),[preview,setPreview]=React.useState(''),[name,setName]=React.useState('');
 const [busy,setBusy]=React.useState(false),[error,setError]=React.useState(''),[dragging,setDragging]=React.useState(false),[editing,setEditing]=React.useState(null),[draft,setDraft]=React.useState(''),[removing,setRemoving]=React.useState(null);
 const picker=React.useRef(null);
 const send=async(url,options,fallback)=>{const response=await fetch(url,options);if(!response.ok)throw Error((await response.json().catch(()=>({}))).error||fallback);return response};
 const load=React.useCallback(async()=>{const data=await(await send(base,{},'Could not load stickers.')).json();setStickers((data.expressions||[]).filter(item=>item.kind==='sticker'))},[base]);
 useLiveEffect(()=>{load().catch(problem=>setError(problem.message))},[load]);
 React.useEffect(()=>()=>{if(preview)URL.revokeObjectURL(preview)},[preview]);
 const run=async work=>{if(busy)return;setBusy(true);setError('');try{await work();await load()}catch(problem){setError(problem.message)}finally{setBusy(false)}};
 const choose=value=>{
  if(value&&!TYPES.includes(value.type)){setError('Choose a PNG, JPG, GIF or WebP image.');return}
  if(value&&value.size>1024*1024){setError('Stickers can be up to 1 MB.');return}
  setError('');setFile(value||null);setPreview(value?URL.createObjectURL(value):'');setName(value?cleanName(emojiFileName(value)):'');
 };
 const upload=event=>{event.preventDefault();if(!file||name.length<2)return;run(async()=>{const body=new FormData();body.append('kind','sticker');body.append('name',name);body.append('image',file);await send(base,{method:'POST',body},'Could not upload this sticker.');choose(null)})};
 const rename=(event,id)=>{event.preventDefault();run(async()=>{await send(`${base}/${id}`,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:draft})},'Could not rename this sticker.');setEditing(null)})};
 const remove=()=>run(async()=>{const id=removing.id;setRemoving(null);await send(`${base}/${id}`,{method:'DELETE'},'Could not remove this sticker.')});
 const count=stickers?.length||0,full=count>=STICKER_LIMIT,shown=(stickers||[]).filter(sticker=>sticker.name.includes(search.trim().toLowerCase().replace(/\s+/g,'_')));
 const drop={onDragOver:event=>{event.preventDefault();if(!busy&&!full)setDragging(true)},onDragLeave:()=>setDragging(false),onDrop:event=>{event.preventDefault();setDragging(false);if(!busy&&!full&&event.dataTransfer.files[0])choose(event.dataTransfer.files[0])}};
 return <>
  <div className="emoji-settings-v2 emoji-reference sticker-settings">
   <label className="emoji-library-search settings-search-field"><Search/><input aria-label="Search uploaded stickers" placeholder="Search stickers" value={search} onChange={event=>setSearch(event.target.value)}/>{search&&<button type="button" aria-label="Clear sticker search" onClick={()=>setSearch('')}><X/></button>}</label>
   <section className="emoji-slot-card"><div><h3>Sticker slots</h3><span>{count} / {STICKER_LIMIT}</span></div><button type="button" disabled={busy||full} onClick={()=>picker.current?.click()}><Upload/>Upload sticker</button><p>Sticker names need at least 2 characters and can use letters, numbers, and underscores. Stickers must be under 1 MB. Square images with a see-through background look best.</p></section>
   <input hidden ref={picker} type="file" accept="image/png,image/jpeg,image/gif,image/webp" onChange={event=>{choose(event.target.files[0]);event.target.value=''}}/>
   {!file?<button type="button" className={`emoji-reference-drop${dragging?' dragging':''}`} disabled={busy||full} onClick={()=>picker.current?.click()} {...drop}><Upload/><span>{full?'All sticker slots are in use':'Drag and drop a sticker here'}</span><small className="emoji-format-hint">PNG, JPG, GIF or WebP · up to 1 MB</small></button>
   :<form className="sticker-upload" onSubmit={upload} {...drop}>
    <button type="button" className="sticker-upload-preview" title="Choose another image" aria-label="Choose another image" disabled={busy} onClick={()=>picker.current?.click()}><img src={preview} alt="Selected sticker"/></button>
    <div className="sticker-upload-fields">
     <h3>Upload a sticker</h3>
     <label htmlFor="sticker-upload-name">Name</label>
     <input id="sticker-upload-name" autoFocus aria-label="Sticker name" disabled={busy} value={name} minLength={2} maxLength={32} required autoComplete="off" placeholder="sticker_name" onChange={event=>setName(cleanName(event.target.value))}/>
     <footer><button type="button" className="sticker-upload-cancel" disabled={busy} onClick={()=>choose(null)}>Cancel</button><button type="submit" className="sticker-upload-save" disabled={busy||name.length<2}>{busy?'Uploading…':'Upload sticker'}</button></footer>
    </div>
   </form>}
   {error&&<p className="emoji-settings-error" role="alert">{error}</p>}
   {shown.length?<section className="sticker-library">{shown.map(sticker=><article key={sticker.id}><img src={sticker.imageUrl} alt=""/>
    {editing===sticker.id?<form onSubmit={event=>rename(event,sticker.id)}><input autoFocus aria-label="Sticker name" value={draft} minLength={2} maxLength={32} required onChange={event=>setDraft(cleanName(event.target.value))} onKeyDown={event=>{if(event.key==='Escape'){event.stopPropagation();setEditing(null)}}}/><span><button type="submit" disabled={busy}>Save</button><button type="button" onClick={()=>setEditing(null)}>Cancel</button></span></form>
    :<><b title={sticker.name}>{sticker.name}</b><div><button type="button" title="Rename" aria-label={`Rename ${sticker.name}`} onClick={()=>{setEditing(sticker.id);setDraft(sticker.name)}}><Pencil/></button><button type="button" className="danger" title="Remove" aria-label={`Remove ${sticker.name}`} onClick={()=>setRemoving(sticker)}><Trash2/></button></div></>}
   </article>)}</section>
   :stickers&&(search||!file)&&<div className="sticker-library-empty"><b>{search?'No stickers found':'No stickers yet'}</b>{search?'Try a different name.':'Upload one for your members to send in chats.'}</div>}
  </div>
  {removing&&<div className="delete-channel-shade" onMouseDown={event=>event.target===event.currentTarget&&setRemoving(null)}><section className="delete-channel-dialog"><header><h2>Remove sticker</h2><button aria-label="Close" onClick={()=>setRemoving(null)}><X/></button></header><p>Remove <b>{removing.name}</b> from this server? Nobody will be able to send it any more. Messages that already use it keep it.</p><footer><button onClick={()=>setRemoving(null)}>Cancel</button><button disabled={busy} onClick={remove}>Remove sticker</button></footer></section></div>}
 </>;
}
