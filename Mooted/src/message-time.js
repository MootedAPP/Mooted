import {formatRelativeMessageTime,hour12Preference as hour12} from './date-format.js';

export const hour12Preference=()=>hour12();

// Message header timestamp: "Today at 20:50", "Yesterday at 20:50", otherwise date and time
// in the user's date format (see date-format.js).
export function formatMessageTime(value,now=new Date()){
  return formatRelativeMessageTime(value,now);
}
