// The server list is refreshed when a message arrives, the open server's channels are not. This gives the channels the
// ping numbers from that same refresh, so a server never shows a ping that none of its channels shows.
export function withChannelPings(detail,communities){
 const mentions=communities.find(community=>String(community.id)===String(detail?.community?.id))?.channelMentions;
 if(!mentions||!detail.channels.some(channel=>(channel.mentionCount||0)!==(mentions[channel.id]||0)))return detail;
 return {...detail,channels:detail.channels.map(channel=>(channel.mentionCount||0)===(mentions[channel.id]||0)?channel:{...channel,mentionCount:mentions[channel.id]||0})};
}
// Reading a channel that is already read changes nothing, so the page is not drawn again for it.
export function withChannelRead(detail,channelId){
 if(!detail.channels.some(channel=>String(channel.id)===String(channelId)&&(channel.mentionCount||channel.unreadCount)))return detail;
 return {...detail,channels:detail.channels.map(channel=>String(channel.id)===String(channelId)?{...channel,mentionCount:0,unreadCount:0}:channel)};
}
