import {createHash} from 'node:crypto';
export function chatSnapshotPayload(payload,known){
 if(!Array.isArray(payload?.messages))return payload;
 const messages=payload.messages.map(message=>{const {cacheVersion:ignored,...content}=message;return {...content,cacheVersion:createHash('sha256').update(JSON.stringify(content)).digest('hex').slice(0,24)}});
 if(!Array.isArray(known))return {...payload,messages};
 const versions=new Map(known.slice(0,300).filter(item=>Array.isArray(item)&&item.length===2).map(([id,version])=>[String(id),version]));
 return {...payload,snapshotDelta:true,messageIds:messages.map(message=>message.id),messages:messages.filter(message=>versions.get(String(message.id))!==message.cacheVersion)};
}
export function chatSnapshotResponse(req,res,next){
 const json=res.json.bind(res);res.json=payload=>json(res.statusCode<400?chatSnapshotPayload(payload,req.method==='POST'?req.body?.known:undefined):payload);next();
}
