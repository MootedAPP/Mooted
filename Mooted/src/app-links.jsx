import React from 'react';
import {FileText,Gem,Globe,LifeBuoy,Link2,Lock} from 'lucide-react';
import {GitHubIcon} from './github-connections.jsx';
const X=()=><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M17.8 3h3.1l-6.8 7.7L22 21h-6.2l-4.9-6.4L5.3 21H2.2l7.2-8.3L1.8 3h6.4l4.4 5.8L17.8 3Zm-1.1 16.2h1.7L7.2 4.7H5.4l11.3 14.5Z"/></svg>;
/** An icon that fits the link: by site first, then by its name. */
export function AppLinkIcon({link}){
 let host='';try{host=new URL(link.url).hostname.replace(/^www\./,'')}catch{}
 const Icon=host==='github.com'?GitHubIcon:['x.com','twitter.com'].includes(host)?X:/privacy/i.test(link.label)?Lock:/terms|licen[cs]e|rules/i.test(link.label)?FileText:/support|help/i.test(link.label)?LifeBuoy:/premium|pro\b|plus/i.test(link.label)?Gem:/website|site|home|dashboard/i.test(link.label)?Globe:Link2;
 return <Icon/>;
}
