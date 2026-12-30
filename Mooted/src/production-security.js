export function publicOrigin(production,configured){
  const url=new URL(configured||(production?'https://mooted.app':'http://localhost:5173'));
  if(url.username||url.password||url.pathname!=='/'||url.search||url.hash||!['http:','https:'].includes(url.protocol)||(production&&url.protocol!=='https:'))throw new Error('PUBLIC_ORIGIN must be an HTTPS origin in production.');
  return url.origin;
}
// Full policy as defence in depth against HTML injection: scripts, connections, workers and
// frames only from this origin (plus its WebSocket origin). Images and media may come from any HTTPS host
// because messages embed remote images, GIFs and videos; styles allow inline because React sets style
// attributes; Google Fonts serves the web fonts.
// Private chats run their encryption as WebAssembly, which needs its own permission. It does not allow eval.
export const contentSecurityPolicy=(socketOrigin,privateChats=false)=>["default-src 'self'","script-src 'self'"+(privateChats?" 'wasm-unsafe-eval'":''),"style-src 'self' 'unsafe-inline' https://fonts.googleapis.com","font-src 'self' data: https://fonts.gstatic.com","img-src 'self' data: blob: https:","media-src 'self' data: blob: https:","connect-src 'self' "+socketOrigin,"worker-src 'self'","manifest-src 'self'","frame-src 'self'"+(privateChats?' blob:':''),"object-src 'none'","base-uri 'self'","frame-ancestors 'none'","form-action 'self'"].join('; ');
// The in-app PDF viewer frames uploaded PDFs from this origin, so only those responses may be framed,
// and only by this origin. The PDF response gets no other CSP directive: Chrome's PDF viewer
// is a plugin, and object-src or sandbox on the PDF document itself can stop it rendering.
const framedPdf=/^\/(?:uploads|community-uploads|note-uploads)\/(?:[\w-]+\/)?[^/]+\.pdf$/i;
export function installSecurityHeaders(app,production){
  const policy=contentSecurityPolicy(publicOrigin(production,process.env.PUBLIC_ORIGIN).replace(/^http/,'ws'),/^(1|true|yes)$/i.test(String(process.env.MOOTED_PRIVATE_CHATS||'')));
  app.use((req,res,next)=>{
    const pdf=framedPdf.test(req.path);
    res.set({'X-Content-Type-Options':'nosniff','X-Frame-Options':pdf?'SAMEORIGIN':'DENY','Referrer-Policy':'strict-origin-when-cross-origin','Cross-Origin-Opener-Policy':'same-origin-allow-popups','X-Permitted-Cross-Domain-Policies':'none','Permissions-Policy':'camera=(self), microphone=(self), display-capture=(self)','Content-Security-Policy':pdf?"frame-ancestors 'self'":policy});
    if(production)res.set('Strict-Transport-Security','max-age=31536000; includeSubDomains');
    if(req.path.startsWith('/api/'))res.set('Cache-Control','no-store');
    next();
  });
}
export function installRequestEncodingProtection(app){
  // Reject encoded request bodies before parsing/upload handling. Do not
  // inflate attacker-controlled gzip, Brotli or deflate streams in this app.
  app.use((req,res,next)=>{
    const encoding=req.get('content-encoding');
    if(encoding&&encoding.trim().toLowerCase()!=='identity')return res.status(415).json({error:'Compressed request bodies are not supported.'});
    next();
  });
}
export function installProductionAssetProtection(app,production){
  if(!production)return;
  app.use((req,res,next)=>{
    let path;try{path=decodeURIComponent(req.path).replace(/\\/g,'/')}catch{return res.status(400).end()}
    if(/^\/(?:@vite|@fs|@id|@react-refresh|__vite|src|node_modules)(?:\/|$)/i.test(path)||/(?:^|\/)\.(?:env(?:\.[^/]*)?|git)(?:\/|$)/i.test(path)||/\.map$/i.test(path)||/^\/(?:vite\.config\.[^/]+|package(?:-lock)?\.json)$/i.test(path))return res.status(404).end();
    next();
  });
}
export function validRequestOrigin(origin,host,production,configuredOrigin){
  try{const url=new URL(origin);return url.origin===origin&&(production?url.origin===configuredOrigin:url.host===host)}catch{return false}
}
