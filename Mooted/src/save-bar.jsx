import React from 'react';
import {TriangleAlert} from 'lucide-react';
import './save-bar.css';

// The bar every settings screen shows while something is unsaved. `className` only places it on that screen.
// Without `onSave` the button submits the form around it.
export function SaveBar({className='',error,busy=false,canSave=true,onUndo,onSave}){
 return <div className={`save-bar ${className}`} role={error?'alert':'status'}>
  <span>{error?<><TriangleAlert aria-hidden="true"/>{error}</>:'You have unsaved changes.'}</span>
  <button type="button" disabled={busy} onClick={onUndo}>Undo</button>
  <button type={onSave?'button':'submit'} className="save-bar-save" disabled={busy||!canSave} onClick={onSave}>{busy?'Saving…':'Save changes'}</button>
 </div>;
}
