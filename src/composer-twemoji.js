import {parse} from '@twemoji/parser';

// Show Unicode emoji typed into the composer as Twemoji images, like sent messages. Each image carries the
// emoji as its data-token, so reading the composer still returns the original text.
const emojiHint=/[©®‼-㊙]|\p{Extended_Pictographic}/u;
export function twemojifyComposer(root){
 if(!root||!emojiHint.test(root.textContent||''))return;
 const selection=window.getSelection();
 const caretNode=selection?.rangeCount&&selection.isCollapsed?selection.anchorNode:null,caretAt=selection?.anchorOffset||0;
 const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT),nodes=[];let node;
 while((node=walker.nextNode()))if(!node.parentElement.closest('[contenteditable="false"],[data-token],.composer-format-code,.composer-format-codeblock'))nodes.push(node);
 let caret=null;
 for(const textNode of nodes){
  const text=textNode.textContent,entities=parse(text);
  if(!entities.length)continue;
  const pieces=[];let offset=0;
  for(const entity of entities){
   const [start,end]=entity.indices;
   if(start>offset)pieces.push({node:document.createTextNode(text.slice(offset,start)),start:offset,end:start});
   const image=document.createElement('img');
   image.className='mooted-twemoji composer-twemoji';
   image.src=entity.url.replace('@latest/','@17.0.3/');
   image.alt=entity.text;image.dataset.token=entity.text;image.contentEditable='false';image.draggable=false;
   image.addEventListener('error',()=>image.replaceWith(document.createTextNode(entity.text)),{once:true});
   pieces.push({node:image,start,end});offset=end;
  }
  if(offset<text.length)pieces.push({node:document.createTextNode(text.slice(offset)),start:offset,end:text.length});
  textNode.replaceWith(...pieces.map(piece=>piece.node));
  if(textNode===caretNode){
   const piece=pieces.find(item=>caretAt>item.start&&caretAt<=item.end);
   caret=!piece?['before',pieces[0].node]:piece.node.nodeType===Node.TEXT_NODE?['in',piece.node,caretAt-piece.start]:['after',piece.node];
  }
 }
 // Safari needs an editable text position after a trailing image.
 if(root.lastChild?.dataset?.token)root.append(document.createTextNode('​'));
 if(!caret)return;
 const range=document.createRange();
 if(caret[0]==='in')range.setStart(caret[1],caret[2]);else if(caret[0]==='after')range.setStartAfter(caret[1]);else range.setStartBefore(caret[1]);
 range.collapse(true);selection.removeAllRanges();selection.addRange(range);
}
