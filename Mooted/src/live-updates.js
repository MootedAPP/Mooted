import React from 'react'

export const LIVE_UPDATE_EVENT='mooted-live-update'

// Re-run data-loading effects when the server invalidates their data, without polling.
export function useLiveEffect(effect,dependencies){
  const [version,setVersion]=React.useState(0)
  React.useEffect(()=>{
    let timer,pending=false
    const refresh=()=>{
      if(document.hidden){pending=true;return}
      pending=false
      clearTimeout(timer)
      timer=setTimeout(()=>setVersion(value=>value+1),150)
    }
    const resume=()=>{if(!document.hidden&&pending)refresh()}
    document.addEventListener("visibilitychange",resume)
    window.addEventListener(LIVE_UPDATE_EVENT,refresh)
    return()=>{clearTimeout(timer);document.removeEventListener("visibilitychange",resume);window.removeEventListener(LIVE_UPDATE_EVENT,refresh)}
  },[])
  React.useEffect(()=>{
    const cleanup=effect()
    return typeof cleanup==='function'?cleanup:undefined
  },[...dependencies,version])
}

export function connectLiveSocket(url,{onOpen,onMessage,onSocket,onClosed,WebSocketClass=WebSocket,recoveryTimeoutMs=8000}){
  let socket,timer,probe,stopped=false,attempt=0,lastReceived=Date.now()
  const page=globalThis.document,pending=new Map()
  const connect=()=>{
    if(stopped)return
    socket=new WebSocketClass(typeof url==='function'?url():url)
    onSocket?.(socket)
    socket.onopen=()=>{attempt=0;lastReceived=Date.now();onOpen?.()}
    socket.onmessage=event=>{
      lastReceived=Date.now()
      clearTimeout(probe);probe=undefined
      try{
        const message=JSON.parse(event.data)
        if(message.type==='pong')return
        if(page?.hidden){
          if(/-typing$/.test(message.type))return
          if(/-updated$/.test(message.type)){
            const key=[message.type,message.communityId,message.channelId,message.conversationId,message.userId].join(':')
            if(pending.size>=100){pending.clear();pending.set('resync',{type:'state-updated'})}
            pending.set(key,message);return
          }
        }
        onMessage(message)
      }catch(error){console.error('Live update failed:',error)}
    }
    socket.onclose=event=>{
      onClosed?.(event)
      if(stopped||event.code===1008)return
      timer=setTimeout(connect,Math.min(30000,1000*2**attempt++))
    }
    socket.onerror=()=>socket.close()
  }
  const resume=()=>{
    if(stopped||page?.hidden)return
    if(socket?.readyState===1&&Date.now()-lastReceived>60000&&!probe){
      const candidate=socket
      candidate.send?.(JSON.stringify({type:'ping'}))
      probe=setTimeout(()=>{probe=undefined;if(!stopped&&socket===candidate&&Date.now()-lastReceived>60000){pending.clear();candidate.close()}},recoveryTimeoutMs)
    }
    const updates=[...pending.values()];pending.clear()
    for(const message of updates){try{onMessage(message)}catch(error){console.error('Live update failed:',error)}}
  }
  page?.addEventListener('visibilitychange',resume)
  const watchdog=setInterval(resume,30000)
  connect()
  return()=>{stopped=true;pending.clear();clearTimeout(probe);clearInterval(watchdog);page?.removeEventListener('visibilitychange',resume);clearTimeout(timer);socket?.close()}
}
