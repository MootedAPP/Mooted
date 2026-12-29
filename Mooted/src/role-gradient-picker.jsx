import React from 'react';
import {roleColourStyle} from './role-colour.js';
export function RoleGradientPicker({value,onChange,name}){
 const colours=value?.match(/#[0-9a-f]{6}/gi)||['#8b7bff','#ef82c4'],gradient=value?.startsWith('linear-gradient');
 const first=colours[0]||'#8b7bff',second=colours[1]||'#ef82c4';
 return <div className="role-gradient-picker"><div role="group" aria-label="Role colour style"><button type="button" aria-pressed={!gradient} onClick={()=>onChange(first)}>Solid</button><button type="button" aria-pressed={!!gradient} onClick={()=>onChange(`linear-gradient(90deg, ${first}, ${second})`)}>Gradient</button></div>{gradient&&<div className="role-gradient-stops"><label>Start colour<input type="color" value={first} onChange={e=>onChange(`linear-gradient(90deg, ${e.target.value}, ${second})`)}/></label><label>End colour<input type="color" value={second} onChange={e=>onChange(`linear-gradient(90deg, ${first}, ${e.target.value})`)}/></label><strong style={roleColourStyle(value)}>{name||'Role preview'}</strong></div>}</div>;
}
