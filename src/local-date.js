// SQLite CURRENT_TIMESTAMP is UTC even though it omits the timezone suffix.
export function localDate(value){
 if(value instanceof Date)return value;
 if(typeof value==='string'&&/^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}:\d{2}(?:\.\d+)?$/.test(value))return new Date(value.replace(' ','T')+'Z');
 return new Date(value);
}
