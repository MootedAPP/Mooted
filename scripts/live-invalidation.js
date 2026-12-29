export const isLiveMutation=(req,status)=>{
  if(!['POST','PUT','PATCH','DELETE'].includes(req.method)||status<200||status>=300||!req.user)return false
  if(/\/(typing|read|preview)(\/|$)/.test(req.path))return false
  // These mutations already publish targeted message events. Avoid reloading the entire app.
  if(/^\/(?:channels\/\d+\/messages|dms\/\d+\/messages|community-messages\/\d+|dm-messages\/\d+)(?:\/|$)/.test(req.path))return false
  // Support requests, the bug board and moderator applications tell the people involved themselves; nothing in the app shell depends on them.
  if(/^\/(?:staff\/)?(?:support|bugs|moderator-applications?)(?:\/|$)/i.test(req.path))return false
  // Viewing a conversation marks it read; refreshing it must not trigger a loop.
  if(req.method==='PATCH'&&/^\/dms\/\d+$/.test(req.path)&&Object.keys(req.body||{}).every(key=>key==='read'||key==='lastReadMessageId'))return false
  return true
}

// snapshot(mutation) runs before the route handler, so recipients can include people the write removes
// (for example the members of a community that is being deleted).
export function liveInvalidationMiddleware({recipients,notify,delay=150,snapshot}){
  const pending=new Set()
  let timer
  return(req,res,next)=>{
    const path=req.path
    const before=snapshot&&['POST','PUT','PATCH','DELETE'].includes(req.method)?snapshot({path,method:req.method}):undefined
    res.on('finish',()=>{
      const mutation={path,method:req.method,user:req.user,body:req.body,before}
      if(!isLiveMutation(mutation,res.statusCode))return
      for(const id of recipients(mutation))pending.add(id)
      if(!timer)timer=setTimeout(()=>{
        timer=null
        const users=[...pending];pending.clear()
        notify(users,{type:'state-updated'})
      },delay)
    })
    next()
  }
}
