import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
export function parsePageMarkdown(source,label='Page'){
 const lines=source.replace(/\r\n/g,'\n').split('\n');
 if(!lines[0]?.startsWith('# '))throw Error(label+': begin with # Your page title');
 const data={title:lines[0].slice(2).trim(),intro:'',sections:[],guides:[]};let heading=null,body=[];
 const flush=()=>{const text=body.join('\n').trim();if(heading===null)data.intro=text;else if(heading.startsWith('FAQ: '))data.guides.push([heading.slice(5),text]);else data.sections.push([heading,text]);body=[]};
 for(const line of lines.slice(1)){if(line.startsWith('## ')){flush();heading=line.slice(3).trim()}else body.push(line)}flush();return data;
}
export function buildSiteContent(){
 const read=name=>JSON.parse(fs.readFileSync(path.join(root,'content',name),'utf8'));
 const settings=read('page-settings.json'),pages={};
 for(const [id,meta]of Object.entries(settings))pages[id]={...meta,...parsePageMarkdown(fs.readFileSync(path.join(root,'content/pages',id+'.md'),'utf8'),id)};
 const safetyTopics=read('safety/topics.json'),safetyGuides=read('safety/articles.json').map(g=>{const page=parsePageMarkdown(fs.readFileSync(path.join(root,'content/safety',g.slug+'.md'),'utf8'),g.slug);return {...g,title:page.title,description:page.intro,sections:page.sections}});
 const generated='// Generated from /content. Edit the Markdown and JSON files there.\n'+Object.entries({pages,safetyTopics,safetyGuides}).map(([key,value])=>'export const '+key+' = '+JSON.stringify(value,null,2)+';').join('\n')+'\n';
 // Every page shows the footer, so it has its own small file and the page text can load only when a page needs it.
 const footer='// Generated from /content/footer.json.\nexport const footer = '+JSON.stringify(read('footer.json'),null,2)+';\n',footerFile=path.join(root,'src/generated/site-footer.js');
 const output=path.join(root,'src/generated/site-content.js');fs.mkdirSync(path.dirname(output),{recursive:true});if(!fs.existsSync(output)||fs.readFileSync(output,'utf8')!==generated)fs.writeFileSync(output,generated);
 if(!fs.existsSync(footerFile)||fs.readFileSync(footerFile,'utf8')!==footer)fs.writeFileSync(footerFile,footer);
 return pages;
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){const pages=buildSiteContent();console.log('Site content built: '+Object.keys(pages).length+' pages.');}
export function siteContentPlugin(){return {name:'editable-site-content',buildStart(){buildSiteContent()},configureServer(server){const directory=path.join(root,'content');server.watcher.add(directory);server.watcher.on('all',(event,file)=>{if(!path.resolve(file).startsWith(directory+path.sep)||!['add','change','unlink'].includes(event))return;try{buildSiteContent()}catch(error){server.ws.send({type:'error',err:{message:error.message,stack:error.stack}})}})}}}
