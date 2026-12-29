import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {createServer} from 'vite';

const server=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'});
try{
 const {default:Markdown}=await server.ssrLoadModule('/src/message-markdown.jsx');
 const payloads=[
  '<script>alert("test")</script>',
  '<img src=x onerror="alert(1)">',
  '<svg onload="alert(1)"></svg>',
  '</div><iframe srcdoc="<script>alert(1)</script>"></iframe>',
  '[click](javascript:alert(1))',
  '[click](data:text/html,<script>alert(1)</script>)',
  '**<img src=x onerror=alert(1)>**',
  '```html\n<script>alert(1)</script>\n```',
  '[safe](https://example.test/"onclick="alert(1))',
 ];
 for(const text of payloads){
  const html=renderToStaticMarkup(React.createElement(Markdown,{text}));
  assert.doesNotMatch(html,/<(?:script|iframe)\b/i,text);
  assert.doesNotMatch(html,/<img\b[^>]*\bonerror\s*=/i,text);
  assert.doesNotMatch(html,/<[^>]+\s(?:onclick|onload|onerror)\s*=/i,text);
  assert.doesNotMatch(html,/(?:href|src)="(?:javascript|data):/i,text);
  if(text.includes('<script>'))assert.ok(html.includes('&lt;script&gt;'),text);
  if(text.includes('<svg '))assert.ok(html.includes('&lt;svg '),text);
 }
 const mention=renderToStaticMarkup(React.createElement(Markdown,{text:'<@123>',members:[{id:123,username:'test',displayName:'<img src=x onerror=alert(1)>'}]}));
 assert.ok(mention.includes('&lt;img'));assert.doesNotMatch(mention,/<img\b/);
 console.log('Message HTML/script payloads are escaped, executable link protocols are not rendered, and mention names remain text.');
}finally{await server.close();}
