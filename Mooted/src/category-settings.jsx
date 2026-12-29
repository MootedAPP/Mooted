import React from 'react';
import {Folder,Settings,Shield} from 'lucide-react';
import {PermissionEditor,usePermissions} from './channel-permissions.jsx';
import {SettingsShell} from './settings-shell.jsx';
import {categoryTree} from './category-tree.js';
import {confirmCategoryDeletion} from './channel-delete-confirm.jsx';

const TABS=[{id:'overview',label:'Overview',icon:Settings},{id:'permissions',label:'Permissions',icon:Shield}];
// The same window as channel settings, for a category.
export function CategorySettings({Select,category,detail,userId,Avatar,onClose,onDone}){
 const [tab,setTab]=React.useState('overview'),[name,setName]=React.useState(category.name),[saved,setSaved]=React.useState(category.name),[target,setTarget]=React.useState(null),[parentId,setParentId]=React.useState(category.parentId||null),[savedParent,setSavedParent]=React.useState(category.parentId||null),[saving,setSaving]=React.useState(false),[error,setError]=React.useState('');
 const permissions=usePermissions(`/api/categories/${category.id}`,{detail,userId}),renamed=name!==saved,moved=parentId!==savedParent,inside=(detail.categories||[]).filter(item=>item.parentId===category.id).length,tops=categoryTree(detail.categories||[]).filter(item=>item.id!==category.id),channels=detail.channels.filter(channel=>String(channel.categoryId)===String(category.id)).length;
 const request=async(method,body,fallback)=>{const response=await fetch(`/api/categories/${category.id}`,{method,...(body?{headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{})});if(!response.ok)throw new Error((await response.json().catch(()=>({}))).error||fallback)};
 const save=async()=>{
  setSaving(true);setError('');
  try{
   if(renamed||moved){await request('PATCH',{name:name.trim(),parentId},'Could not save the category.');setSaved(name.trim());setName(name.trim());setSavedParent(parentId)}
   if(permissions.dirty){await permissions.save();window.dispatchEvent(new CustomEvent('mooted-toast',{detail:{title:'Category saved',message:'Synced channels were updated too. Channels with their own permissions stay as they are.',tone:'success'}}))}
   onDone?.({keepOpen:true});return true;
  }catch(cause){setError(cause.message);return false}finally{setSaving(false)}
 };
 const remove=async()=>{
  if(!await confirmCategoryDeletion(saved,channels,inside))return;
  try{await request('DELETE',null,'Could not delete the category.');onDone?.({})}catch(cause){setError(cause.message)}
 };
 return <SettingsShell label="Category settings" icon={<Folder/>} name={saved} tabs={TABS} tab={tab} onTab={id=>{setTab(id);setError('')}} title={TABS.find(item=>item.id===tab).label}
  dirty={renamed||moved||permissions.dirty} saving={saving} error={error} canSave={Boolean(name.trim())} onSave={save} onReset={()=>{setName(saved);setParentId(savedParent);permissions.reset();setError('')}} onDelete={remove} deleteLabel="Delete category" onClose={onClose}>
  {tab==='overview'?<><section className="chset-field"><h3>Category name</h3><input className="chset-input" aria-label="Category name" value={name} maxLength={100} onChange={event=>setName(event.target.value)}/></section>{(tops.length>0||parentId)&&<section className="chset-field"><h3>Put it inside</h3><p>{inside?'This category has categories inside it, so it can’t go inside another one.':'It keeps its own permissions when you move it.'}</p><Select className="chset-select" ariaLabel="Put it inside" disabled={inside>0} value={parentId||''} onChange={event=>setParentId(Number(event.target.value)||null)}><option value="">Not inside another category</option>{tops.map(item=><option key={item.id} value={item.id}>{item.name}</option>)}</Select></section>}</>
   :<PermissionEditor permissions={permissions} detail={detail} Avatar={Avatar} kind="category" noun="category" selected={target} onSelect={setTarget}/>}
 </SettingsShell>;
}
