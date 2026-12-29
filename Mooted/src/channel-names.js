import React from 'react';
// The channel list for things that only link to channels. It stays the same object while just unread numbers, pings or
// the newest message change, so chat messages are not all drawn again whenever somebody talks.
const counts=new Set(['mentionCount','unreadCount','unread','lastMessageId','lastMessageAt','latestMessageId']);
export const channelNamesKey=channels=>JSON.stringify(channels||[],(name,value)=>counts.has(name)?undefined:value);
export function useChannelNames(channels){
 const kept=React.useRef({key:null,list:[],from:undefined});
 if(kept.current.from!==channels){const key=channelNamesKey(channels);kept.current={key,list:key===kept.current.key?kept.current.list:channels||[],from:channels}}
 return kept.current.list;
}
