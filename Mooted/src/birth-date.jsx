import {MootedSelect} from './mooted-select.jsx';
import React from 'react';
import './birth-date.css';
export const birthMonthDays=(year,month)=>month?new Date(Date.UTC(Number(year)||2000,Number(month),0)).getUTCDate():31;
const months=['January','February','March','April','May','June','July','August','September','October','November','December'];
export function BirthDate(){
 const [month,setMonth]=React.useState(''),[day,setDay]=React.useState(''),[year,setYear]=React.useState('');
 const days=birthMonthDays(year,month),currentYear=new Date().getFullYear();
 const change=(part,value)=>{
  if(part==='month')setMonth(value);else setYear(value);
  if(Number(day)>birthMonthDays(part==='year'?value:year,part==='month'?value:month))setDay('');
 };
 const date=year&&month&&day?`${year}-${month.padStart(2,'0')}-${day.padStart(2,'0')}`:'';
 return <fieldset className="birth-date"><legend>Date of birth <b>*</b></legend><div className="birth-date-fields">
  <label><span className="birth-date-sr">Birth month</span><MootedSelect required autoComplete="bday-month" aria-label="Birth month" value={month} onChange={event=>change('month',event.target.value)}><option value="" disabled>Month</option>{months.map((name,index)=><option key={name} value={String(index+1)}>{name}</option>)}</MootedSelect></label>
  <label><span className="birth-date-sr">Birth day</span><MootedSelect required autoComplete="bday-day" aria-label="Birth day" value={day} onChange={event=>setDay(event.target.value)}><option value="" disabled>Day</option>{Array.from({length:days},(_,index)=><option key={index+1} value={String(index+1)}>{index+1}</option>)}</MootedSelect></label>
  <label><span className="birth-date-sr">Birth year</span><MootedSelect required autoComplete="bday-year" aria-label="Birth year" value={year} onChange={event=>change('year',event.target.value)}><option value="" disabled>Year</option>{Array.from({length:currentYear-1899},(_,index)=><option key={currentYear-index} value={String(currentYear-index)}>{currentYear-index}</option>)}</MootedSelect></label>
 </div><input type="hidden" name="birthday" value={date}/></fieldset>;
}
