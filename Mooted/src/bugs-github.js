// Copies bug board reports to GitHub issues. Off until GITHUB_ISSUES_REPO and GITHUB_ISSUES_TOKEN are both set.
//
// The board stays the original: a changed report updates its issue, a closed or reopened report closes or reopens it, and
// a removed or erased report has its text taken off the issue. Triggers note what changed and a timer sends it, so a slow or
// failing GitHub never holds up the person who is reporting.
//
// One thing comes back: closing or reopening an issue on GitHub changes the status of its report. Only people with access to
// the repository can do that. The server asks GitHub for changed issues every minute, so GitHub never has to reach the server.
import crypto from 'node:crypto';
import {BUG_PLATFORMS,bugPath,bugStatus} from './bugs-shared.js';

const minute=60_000;
const repoPattern=/^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})\/[A-Za-z0-9._-]{1,100}$/;
const platformLabel=id=>BUG_PLATFORMS.find(([key])=>key===id)?.[1]||id;
// Statuses where staff agreed that it is a real problem.
const CONFIRMED=['confirmed','progress','pending','awaiting'];
const COMPLETED=['fixed','answered'];
/** The status a report gets when its issue is closed or reopened on GitHub. */
export const statusFromIssue=issue=>issue.state!=='closed'?'confirmed':issue.state_reason==='not_planned'||issue.state_reason==='duplicate'?'wontfix':'fixed';

// Text written by anyone must not ping people, link other issues, load pictures or hide the rest of the issue.
export const issueText=value=>String(value||'')
 .replace(/<(?=[a-z/!?])/gi,'&lt;')
 .replace(/@(?=[a-z0-9])/gi,'@\u2060').replace(/#(?=\d)/g,'#\u2060').replace(/\bGH-(?=\d)/gi,'GH\u2011')
 .replace(/!\[/g,'!\\[').replace(/`{3,}|~{3,}/g,fence=>[...fence].map(mark=>'\\'+mark).join(''));

export function issueFor(bug,{tags=[],platforms=[],files=0,origin,marker,original=null}){
 if(!bug||bug.removed_at)return {title:'Removed report',body:`This report was removed from the bug board.\n\n<!-- ${marker} -->`,open:false,reason:'not_planned'};
 const status=bugStatus(bug.status),section=(title,text)=>`### ${title}\n\n${issueText(text)}`;
 const facts=[`**Status on the board:** ${status.label}`,`**Platforms:** ${platforms.map(platformLabel).join(', ')}`];
 if(original)facts.push(`**Duplicate of:** ${original.number?'#'+original.number:origin+bugPath(original.bug)}`);
 if(tags.length)facts.push(`**Tags:** ${tags.join(', ')}`);
 if(bug.build_info)facts.push(`**Build:** ${issueText(bug.build_info).replace(/\s+/g,' ')}`);
 if(files)facts.push(`**Files:** ${files} on the bug board`);
 return {title:bug.title,open:status.open,reason:COMPLETED.includes(bug.status)?'completed':'not_planned',body:[
  `Reported on the bug board: ${origin}${bugPath(bug)}`,section('Steps to reproduce',bug.steps),section('Expected',bug.expected),section('What happens',bug.actual),
  facts.join('\n'),`<sub>Copied automatically. Changes to this description are overwritten when the report changes.</sub>`,`<!-- ${marker} -->`,
 ].join('\n\n')};
}

/** `onIssue(bugId,status,reason)` changes the status of a report after somebody closed or reopened its issue. */
export function installBugIssues({db,origin,production,onIssue,env=process.env,log=console}){
 const repo=String(env.GITHUB_ISSUES_REPO||'').trim(),token=String(env.GITHUB_ISSUES_TOKEN||'').trim();
 if(!repo&&!token)return null;
 if(!repoPattern.test(repo)||!token){log.error('Bug reports are not copied to GitHub: set GITHUB_ISSUES_REPO (owner/name) and GITHUB_ISSUES_TOKEN.');return null}
 const onlyConfirmed=String(env.GITHUB_ISSUES_WHEN||'').trim()==='confirmed';
 // A stand-in for GitHub, in tests.
 const api=(!production&&env.MOOTED_GITHUB_API_URL||'https://api.github.com')+'/repos/'+repo+'/issues';

 // No foreign key: when a report is erased, its issue still has to be cleared.
 db.exec(`CREATE TABLE IF NOT EXISTS bug_issue_repos(repo TEXT PRIMARY KEY,after_id INTEGER NOT NULL);
  CREATE TABLE IF NOT EXISTS bug_issues(
   repo TEXT NOT NULL,bug_id INTEGER NOT NULL,
   marker TEXT NOT NULL,
   number INTEGER,url TEXT NOT NULL DEFAULT '',
   sent INTEGER NOT NULL DEFAULT 0,
   open INTEGER NOT NULL DEFAULT 1,
   revision INTEGER NOT NULL DEFAULT 1,
   synced INTEGER NOT NULL DEFAULT 0,
   given_up INTEGER NOT NULL DEFAULT 0,
   PRIMARY KEY(repo,bug_id)
  );
  CREATE INDEX IF NOT EXISTS bug_issues_bug ON bug_issues(bug_id);
  CREATE TRIGGER IF NOT EXISTS bug_issues_changed AFTER UPDATE OF title,steps,expected,actual,build_info,status,duplicate_of,removed_at ON bug_reports BEGIN UPDATE bug_issues SET revision=revision+1 WHERE bug_id=NEW.id; END;
  CREATE TRIGGER IF NOT EXISTS bug_issues_erased AFTER DELETE ON bug_reports BEGIN UPDATE bug_issues SET revision=revision+1 WHERE bug_id=OLD.id; END;
  CREATE TRIGGER IF NOT EXISTS bug_issues_labelled AFTER INSERT ON bug_labels BEGIN UPDATE bug_issues SET revision=revision+1 WHERE bug_id=NEW.bug_id; END;
  CREATE TRIGGER IF NOT EXISTS bug_issues_unlabelled AFTER DELETE ON bug_labels BEGIN UPDATE bug_issues SET revision=revision+1 WHERE bug_id=OLD.bug_id; END;`);
 const addColumn=(table,name,type)=>{if(!db.prepare(`PRAGMA table_info(${table})`).all().some(column=>column.name===name))db.exec(`ALTER TABLE ${table} ADD COLUMN ${name} ${type}`)};
 addColumn('bug_issue_repos','seen_until',"TEXT NOT NULL DEFAULT ''"); // GitHub's time of the last change that was looked at
 addColumn('bug_issues','written_at',"TEXT NOT NULL DEFAULT ''"); // GitHub's time of our own last change
 // Reports from before this was switched on stay on the board only.
 db.prepare('INSERT OR IGNORE INTO bug_issue_repos(repo,after_id) SELECT ?,COALESCE(MAX(id),0) FROM bug_reports').run(repo);
 const afterId=db.prepare('SELECT after_id FROM bug_issue_repos WHERE repo=?').get(repo).after_id;

 const fresh=db.prepare(`SELECT id FROM bug_reports b WHERE id>? AND removed_at='' ${onlyConfirmed?`AND status IN (${CONFIRMED.map(id=>`'${id}'`).join(',')})`:''} AND NOT EXISTS(SELECT 1 FROM bug_issues i WHERE i.repo=? AND i.bug_id=b.id) ORDER BY id LIMIT 50`);
 const add=db.prepare('INSERT INTO bug_issues(repo,bug_id,marker) VALUES(?,?,?)');
 const next=db.prepare('SELECT * FROM bug_issues WHERE repo=? AND given_up=0 AND synced<revision ORDER BY bug_id LIMIT 1');
 const report=db.prepare('SELECT * FROM bug_reports WHERE id=?'),numberOf=db.prepare('SELECT number,url FROM bug_issues WHERE repo=? AND bug_id=? AND number IS NOT NULL');
 const labels=db.prepare('SELECT value FROM bug_labels WHERE bug_id=? AND kind=? ORDER BY value').pluck(),fileCount=db.prepare('SELECT COUNT(*) FROM case_files WHERE bug_id=?').pluck();
 const patchRow=(row,changes)=>{const keys=Object.keys(changes);db.prepare(`UPDATE bug_issues SET ${keys.map(key=>key+'=?').join(',')} WHERE repo=? AND bug_id=?`).run(...Object.values(changes),repo,row.bug_id)};

 const ask=async(method,url,body)=>{
  const response=await fetch(url,{method,signal:AbortSignal.timeout(20_000),body:body?JSON.stringify(body):undefined,
   headers:{Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28','User-Agent':'Mooted',Authorization:'Bearer '+token,...(body?{'Content-Type':'application/json'}:{})}});
  if(response.ok)return response.json();
  await response.body?.cancel();
  const wait=Number(response.headers.get('retry-after'))*1000||(response.headers.get('x-ratelimit-remaining')==='0'?Number(response.headers.get('x-ratelimit-reset'))*1000-Date.now():0);
  throw Object.assign(Error('GitHub answered '+response.status),{status:response.status,wait:Math.max(0,wait||0)});
 };
 const describe=row=>{
  const bug=report.get(row.bug_id),original=bug?.duplicate_of?report.get(bug.duplicate_of):null;
  return issueFor(bug,{origin,marker:row.marker,tags:labels.all(row.bug_id,'tag'),platforms:labels.all(row.bug_id,'platform'),files:fileCount.get(row.bug_id),
   original:original&&!original.removed_at?{bug:original,number:numberOf.get(repo,original.id)?.number}:null});
 };
 const send=async row=>{
  let {number}=row,known=Boolean(row.open);
  if(!number){
   // Removed before it was ever sent: nothing to clear.
   const issue=describe(row),bug=report.get(row.bug_id);
   if(!row.sent&&(!bug||bug.removed_at))return patchRow(row,{synced:row.revision});
   // An earlier try may have arrived without an answer. The marker is random, so nobody can pose as that issue.
   let made=row.sent?(await ask('GET',api+'?state=all&sort=created&direction=desc&per_page=100')).find(item=>String(item.body||'').includes(row.marker)):null;
   if(!made){patchRow(row,{sent:1});made=await ask('POST',api,{title:issue.title,body:issue.body,labels:['bug']})}
   number=made.number;known=made.state!=='closed';
   patchRow(row,{number,url:/^https:\/\//.test(made.html_url)?made.html_url:'',open:Number(known),written_at:made.updated_at||''});
  }
  const issue=describe(row),change={title:issue.title,body:issue.body};
  // Only when the board itself changed, so closing an issue by hand on GitHub is not undone by an edit.
  if(issue.open!==known)Object.assign(change,issue.open?{state:'open',state_reason:'reopened'}:{state:'closed',state_reason:issue.reason});
  const saved=row.number||change.state?await ask('PATCH',api+'/'+number,change):null;
  patchRow(row,{synced:row.revision,open:Number(issue.open),...(saved?.updated_at?{written_at:saved.updated_at}:{})});
 };

 // Closed or reopened on GitHub. `open` is what the board last knew, so a change that came from the board is never sent back.
 const linked=db.prepare('SELECT * FROM bug_issues WHERE repo=? AND number=? AND given_up=0');
 const take=db.transaction(issue=>{
  const row=linked.get(repo,issue.number),open=issue.state!=='closed';
  // A report with a change still to be sent is left for the next round. A list from before our own last change is out of date.
  if(!row||row.synced<row.revision||Boolean(row.open)===open||issue.updated_at<row.written_at)return;
  patchRow(row,{open:Number(open)});
  const bug=report.get(row.bug_id);if(!bug||bug.removed_at||bugStatus(bug.status).open===open)return;
  onIssue(bug.id,statusFromIssue(issue),`Issue #${issue.number} was ${open?'reopened':'closed'} on GitHub.`);
 });
 const readChanges=async()=>{
  let since=db.prepare('SELECT seen_until FROM bug_issue_repos WHERE repo=?').pluck().get(repo)||new Date(Date.now()-minute).toISOString().slice(0,19)+'Z';
  for(let page=0;page<10;page++){
   const changed=await ask('GET',`${api}?state=all&sort=updated&direction=asc&per_page=100&since=${encodeURIComponent(since)}`);
   for(const issue of changed)if(!issue.pull_request)take(issue);
   const last=changed.at(-1)?.updated_at||since,stuck=last===since;since=last;
   db.prepare('UPDATE bug_issue_repos SET seen_until=? WHERE repo=?').run(since,repo);
   if(changed.length<100||stuck)return;
  }
 };

 let busy=false,failures=0,pausedUntil=0,readAt=0;
 const run=async()=>{
  if(busy||Date.now()<pausedUntil)return;
  busy=true;
  try{
   for(const {id} of fresh.all(afterId,repo))add.run(repo,id,'mooted-bug:'+crypto.randomUUID());
   for(let row;row=next.get(repo);){
    try{await send(row);failures=0}
    catch(error){
     // The issue was deleted or moved, or GitHub refuses this one report: leave it and go on.
     if(error.status===422||row.number&&[404,410].includes(error.status)){patchRow(row,{given_up:1});log.error(`Bug report #${row.bug_id} is no longer copied to GitHub: ${error.message}`);continue}
     throw error;
    }
    await new Promise(resolve=>setTimeout(resolve,production?1100:0)); // GitHub asks for at least a second between changes.
   }
   if(Date.now()-readAt>=(production?minute:200)){readAt=Date.now();await readChanges();failures=0}
  }catch(error){
   failures++;pausedUntil=Date.now()+Math.max(error.wait||0,Math.min(60,2**(failures-1))*(production?minute:100));
   log.error(`Copying bug reports to GitHub paused: ${error.status?error.message:error.name}`);
  }finally{busy=false}
 };
 setInterval(run,production?15_000:100).unref();
 return {issue:bugId=>{const row=numberOf.get(repo,bugId);return row?.url?{number:row.number,url:row.url}:null}};
}
