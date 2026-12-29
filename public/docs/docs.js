// Docs work fully without JavaScript; this adds search, the mobile menu and copy buttons.
const input=document.querySelector('#search'),results=document.querySelector('#search-results');
let index=null,active=-1;
const load=async()=>index??=await fetch('/docs/search.json').then(response=>response.json()).catch(()=>[]);
const escape=value=>String(value).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function score(item,terms){const hay=[item.title,item.path,item.method,item.section,item.text].filter(Boolean).join(' ').toLowerCase();if(!terms.every(term=>hay.includes(term)))return 0;return (item.title.toLowerCase().startsWith(terms[0])?3:1)+(item.type==='page'?1:0)}
async function search(){
 const terms=input.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
 if(!terms.length){results.hidden=true;results.innerHTML='';return}
 const items=(await load()).map(item=>[score(item,terms),item]).filter(([value])=>value).sort((a,b)=>b[0]-a[0]).slice(0,10).map(([,item])=>item);
 active=items.length?0:-1;
 results.innerHTML=items.length?items.map((item,i)=>`<li><a href="${item.url}"${i===0?' class="active"':''}>${item.method?`<span class="method ${item.method}">${item.method}</span> `:''}${escape(item.title)}<small>${escape(item.path||item.section)}</small></a></li>`).join(''):'<li class="empty">No matches</li>';
 results.hidden=false;
}
input?.addEventListener('input',search);
input?.addEventListener('keydown',event=>{
 const links=[...results.querySelectorAll('a')];if(!links.length)return;
 if(event.key==='ArrowDown'||event.key==='ArrowUp'){event.preventDefault();links[active]?.classList.remove('active');active=(active+(event.key==='ArrowDown'?1:-1)+links.length)%links.length;links[active].classList.add('active');links[active].scrollIntoView({block:'nearest'})}
 if(event.key==='Enter'&&links[active]){event.preventDefault();input.blur();links[active].click()}
});
document.querySelector('#menu')?.addEventListener('click',event=>{const open=document.body.classList.toggle('menu-open');event.currentTarget.setAttribute('aria-expanded',String(open))});
document.addEventListener('pointerdown',event=>{if(!event.target.closest('.search')&&results)results.hidden=true;if(!event.target.closest('#sidebar,#menu')){document.body.classList.remove('menu-open');document.querySelector('#menu')?.setAttribute('aria-expanded','false')}});
input?.addEventListener('focus',search);
document.addEventListener('keydown',event=>{
 if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='k'){event.preventDefault();input?.focus();input?.select()}
 if(event.key==='Escape'){document.body.classList.remove('menu-open');if(results&&!results.hidden){results.hidden=true;input.value=''}}
});
document.addEventListener('click',async event=>{const button=event.target.closest('.copy');if(!button)return;try{await navigator.clipboard.writeText(button.parentElement.querySelector('code').textContent);button.textContent='Copied';setTimeout(()=>button.textContent='Copy',1200)}catch{button.textContent='Select text'}});
// Highlight the section being read, in the menu and in "On this page".
let observer=null;
function watch(){
 observer?.disconnect();document.querySelectorAll('.toc a[aria-current]').forEach(link=>link.removeAttribute('aria-current'));
 const links=new Map();for(const link of document.querySelectorAll('.toc a'))if(link.pathname===location.pathname){const id=decodeURIComponent(link.hash.slice(1));links.set(id,[...(links.get(id)||[]),link])}
 if(!links.size||!('IntersectionObserver' in window))return;
 let current=[];
 observer=new IntersectionObserver(entries=>{for(const entry of entries)if(entry.isIntersecting){current.forEach(link=>link.removeAttribute('aria-current'));current=links.get(entry.target.id)||[];current.forEach(link=>link.setAttribute('aria-current','location'))}},{rootMargin:'-70px 0px -70% 0px'});
 for(const id of links.keys()){const target=document.getElementById(id);if(target)observer.observe(target)}
}
watch();

// Links to other docs pages swap only the page itself, so the menu keeps its place and its open dropdowns.
const sidebar=document.querySelector('#sidebar'),pages=new Map();
const isDocs=url=>url.origin===location.origin&&/^\/docs\/(?:[a-z0-9-]+\/)?$/.test(url.pathname);
const getPage=path=>{if(!pages.has(path))pages.set(path,fetch(path).then(response=>{if(!response.ok)throw Error('Not found');return response.text()}).then(html=>new DOMParser().parseFromString(html,'text/html')).catch(error=>{pages.delete(path);throw error}));return pages.get(path)};
const scrollToHash=hash=>{const target=hash&&document.getElementById(decodeURIComponent(hash.slice(1)));if(target)target.scrollIntoView();else scrollTo(0,0)};
let shown=location.pathname,visit=0;
async function show(url,{push=false,top=null}={}){
 const turn=++visit;let next;
 try{next=await getPage(url.pathname);if(!next.querySelector('#content'))throw Error('Not a docs page')}catch{if(turn===visit)location.href=url.href;return}
 if(turn!==visit)return;
 if(push){history.replaceState({top:scrollY},'');history.pushState(null,'',url.href)}
 shown=url.pathname;document.title=next.title;document.body.className=next.body.className;
 document.querySelector('#content').replaceWith(next.querySelector('#content').cloneNode(true));
 document.querySelector('.on-page')?.remove();const contents=next.querySelector('.on-page');if(contents)sidebar.after(contents.cloneNode(true));
 sidebar.querySelector('[aria-current=page]')?.removeAttribute('aria-current');
 const link=[...sidebar.querySelectorAll('a')].find(item=>!item.hash&&item.pathname===url.pathname);link?.setAttribute('aria-current','page');
 const group=link?.closest('.group');if(group&&!group.classList.contains('open')){group.classList.add('open');group.querySelector('.more').setAttribute('aria-expanded','true')}
 if(top!=null)scrollTo(0,top);else scrollToHash(url.hash);
 watch();
}
history.scrollRestoration='manual';addEventListener('pagehide',()=>history.scrollRestoration='auto');
const closeMenus=()=>{document.body.classList.remove('menu-open');document.querySelector('#menu')?.setAttribute('aria-expanded','false');if(results)results.hidden=true};
document.addEventListener('click',event=>{
 const link=event.target.closest('a');if(!link||event.defaultPrevented||event.button||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey||link.target)return;
 const url=new URL(link.href);if(!isDocs(url))return;
 closeMenus();
 if(url.pathname===shown){if(url.hash){history.replaceState({top:scrollY},'');return}event.preventDefault();scrollTo(0,0);return}
 event.preventDefault();show(url,{push:true});
});
addEventListener('popstate',event=>{const url=new URL(location.href),top=event.state?.top??null;if(!isDocs(url))return;if(url.pathname!==shown)show(url,{top});else if(top!=null)scrollTo(0,top);else scrollToHash(url.hash)});
// Fetch a page as soon as someone points at its link, so it opens at once.
document.addEventListener('pointerover',event=>{const link=event.target.closest('a');if(!link)return;const url=new URL(link.href);if(isDocs(url)&&url.pathname!==shown)getPage(url.pathname).catch(()=>{})});

// Bring the open page into view in a long menu.
const here=document.querySelector('#sidebar [aria-current=page]');if(here&&here.offsetTop>innerHeight-160)sidebar.scrollTop=here.offsetTop-120;

// Dropdowns in the menu: clicking anywhere on the row opens or closes it.
sidebar.addEventListener('click',event=>{
 const tab=event.target.closest('.tab');if(!tab)return;
 if(event.ctrlKey||event.metaKey||event.shiftKey)return;
 event.preventDefault();event.stopImmediatePropagation();
 tab.querySelector('.more').setAttribute('aria-expanded',String(tab.parentElement.classList.toggle('open')));
},true);
