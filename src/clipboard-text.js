// Browsers may copy a rich link whose plain text is the page title.
export function clipboardText(data){
 if(!data)return '';
 const plain=data.getData('text/plain')||'',uri=(data.getData('text/uri-list')||'').split(/\r?\n/).find(line=>line.trim()&&!line.startsWith('#'));
 if(uri&&/^https?:\/\//i.test(uri.trim()))return uri.trim();
 const html=data.getData('text/html');
 if(html&&typeof DOMParser!=='undefined'){
  const doc=new DOMParser().parseFromString(html,'text/html'),links=[...doc.querySelectorAll('a[href]')];
  if(links.length===1){const link=links[0],href=link.getAttribute('href')||'',label=(link.textContent||'').trim(),body=(doc.body.textContent||'').trim();
   if(/^https?:\/\//i.test(href)&&(!plain.trim()||plain.trim()===label||plain.trim()===href)&&(!body||body===label))return href;
  }
 }
 return plain;
}
