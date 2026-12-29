// Preserve raw Markdown while styling its meaning inside the editable composer.
export function composerFormatParts(text){
 const pattern=/\\[\\\x60*_[\]()>#~|+-]|\x60\x60\x60[\s\S]*?\x60\x60\x60|\x60[^\x60\n]+\x60|\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)|\*\*\*[^\n]+?\*\*\*|\*\*[^\n]+?\*\*|__[^\n]+?__|~~[^\n]+?~~|\|\|[^\n]+?\|\||\*[^*\n]+\*|_[^_\n]+_|^>>> [^\n]*|^> [^\n]*|^#{1,3} [^\n]*\S[^\n]*|^-# [^\n]*|^ *([-*]|\d+\.) [^\n]*|@(?:everyone|here)\b/gim;
 const parts=[];let last=0;
 for(const match of text.matchAll(pattern)){
  // As in sent messages' pings, @everyone only counts at the start of a word.
  if(match[0][0]==='@'&&match.index&&/\S/.test(text[match.index-1]))continue;
  if(match.index>last)parts.push({text:text.slice(last,match.index)});
  const raw=match[0];let kind,size=1,closing=true;
  if(raw.startsWith('\\')){kind='escape';closing=false}
  else if(raw.startsWith('@')){kind='mention';size=0;closing=false}
  else if(raw.startsWith('\x60\x60\x60')){kind='codeblock';size=3}
  else if(raw.startsWith('\x60'))kind='code';
  else if(raw.startsWith('[')){kind='link';size=0;closing=false}
  else if(raw.startsWith('***')){kind='bolditalic';size=3}
  else if(raw.startsWith('**')){kind='bold';size=2}
  else if(raw.startsWith('__')){kind='underline';size=2}
  else if(raw.startsWith('~~')){kind='strike';size=2}
  else if(raw.startsWith('||')){kind='spoiler';size=2}
  else if(raw.startsWith('>')){kind='quote';size=raw.startsWith('>>>')?4:2;closing=false}
  else if(raw.startsWith('#')){size=raw.indexOf(' ')+1;kind='heading'+(size-1);closing=false}
  else if(raw.startsWith('-# ')){kind='subtext';size=3;closing=false}
  else if(/^ *([-*]|\d+\.) /.test(raw)){kind='list';size=raw.match(/^ *([-*]|\d+\.) /)[0].length;closing=false}
  else kind='italic';
  parts.push({text:raw,kind,size,closing});last=match.index+raw.length;
 }
 if(last<text.length)parts.push({text:text.slice(last)});
 return parts;
}
// Caret bookkeeping that counts inline token elements (custom emoji, Twemoji, mentions) as one character each,
// so the caret stays after an emoji when the composer is rebuilt.
function caretUnits(root){
 const walker=document.createTreeWalker(root,NodeFilter.SHOW_ELEMENT|NodeFilter.SHOW_TEXT),units=[];let node;
 while((node=walker.nextNode())){
  const token=node.parentElement?.closest('[data-token]');
  if(token&&token!==node&&root.contains(token))continue;
  if(node.nodeType===Node.TEXT_NODE||node.nodeName==='BR'||node.dataset?.token!=null)units.push(node);
 }
 return units;
}
const indexIn=node=>Array.prototype.indexOf.call(node.parentNode.childNodes,node);
export function caretOffset(root,node,pos){
 if(!node||!root.contains(node))return 0;
 const range=document.createRange();range.setStart(node,pos);range.collapse(true);let total=0;
 for(const unit of caretUnits(root)){
  if(unit.nodeType===Node.TEXT_NODE){if(unit===node)return total+pos;if(range.comparePoint(unit,unit.length)<0)total+=unit.length;else break}
  else{if(range.comparePoint(unit.parentNode,indexIn(unit)+1)<=0)total+=1;else break}
 }
 return total;
}
export function caretPoint(root,target,rawTokens=false){
 for(const unit of caretUnits(root)){
  if(unit.nodeType===Node.TEXT_NODE){if(target<=unit.length)return [unit,target];target-=unit.length;continue}
  if(target===0)return [unit.parentNode,indexIn(unit)];
  const size=rawTokens&&unit.dataset?.token?unit.dataset.token.length:1;
  if(target<size)return [unit.parentNode,indexIn(unit)];
  target-=size;
  if(target===0)return [unit.parentNode,indexIn(unit)+1];
 }
 return [root,root.childNodes.length];
}
export function decorateComposer(root){
 if(!root)return;
 // Plain text needs no DOM reconstruction or selection bookkeeping.
 if(!/[\\`*_~|>#[\]()@-]/.test(root.textContent||'')&&!root.querySelector('[data-composer-format],font,span[style]'))return;
 const selection=window.getSelection();
 const offset=(node,pos)=>caretOffset(root,node,pos);
 const saved=selection?.rangeCount&&root.contains(selection.anchorNode)&&root.contains(selection.focusNode)?[offset(selection.anchorNode,selection.anchorOffset),offset(selection.focusNode,selection.focusOffset)]:null;
 // Unwrap previous formatting but keep inline images (emoji) that sit inside it.
 root.querySelectorAll('[data-composer-format],.composer-format-marker,font,span[style]').forEach(node=>{
  if(!node.closest('[contenteditable="false"],[data-token]'))node.replaceWith(...node.childNodes);
 });
 root.normalize();
 const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT),nodes=[];let node;
 while((node=walker.nextNode()))if(!node.parentElement.closest('[contenteditable="false"],[data-token]'))nodes.push(node);
 const render=part=>{if(!part.kind)return document.createTextNode(part.text);const span=document.createElement('span');span.dataset.composerFormat=part.kind;span.className=`composer-format-${part.kind}`;
  const marker=text=>{const mark=document.createElement('span');mark.className='composer-format-marker';mark.textContent=text;return mark};
  const content=part.text.slice(part.size,part.closing?-part.size:undefined);
  if(part.size)span.append(marker(part.text.slice(0,part.size)));
  if(['bold','italic','bolditalic','underline','strike','spoiler','quote','list','heading1','heading2','heading3','subtext'].includes(part.kind))span.append(...composerFormatParts(content).map(render));else span.append(document.createTextNode(content));
  if(part.closing)span.append(marker(part.text.slice(-part.size)));return span;
 };
 let codeOpen=false,multiQuote=false;
 for(const node of nodes){
  const text=node.textContent;
  if(/^```/.test(text)&&!/^```[\s\S]+```/.test(text)){
   codeOpen=!codeOpen;node.replaceWith(render({text,kind:'codeblock',size:0,closing:false}));continue;
  }
  if(codeOpen){node.replaceWith(render({text,kind:'codeblock',size:0,closing:false}));continue}
  if(text.startsWith('>>> '))multiQuote=true;
  const parts=composerFormatParts(text);
  if(multiQuote&&!text.startsWith('>>> ')){const span=document.createElement('span');span.dataset.composerFormat='quote';span.className='composer-format-quote';span.append(...parts.map(render));node.replaceWith(span)}
  else if(parts.some(part=>part.kind))node.replaceWith(...parts.map(render));
 }

 if(saved){const a=caretPoint(root,saved[0]),b=caretPoint(root,saved[1]);selection.setBaseAndExtent(...a,...b)}
}
