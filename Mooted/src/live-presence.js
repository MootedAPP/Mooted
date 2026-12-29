// Who is online changes all the time in a big server. Changes are gathered for a moment and written into the
// lists already on screen, so nobody going on or offline makes the app download those lists again.
export const PRESENCE_DELAY=400;
const sameId=value=>String(value);

export function patchPresence(people,changes){
  let changed=false;
  const next=people.map(person=>{
    const update=changes.get(sameId(person.id));
    if(!update)return person;
    const online=Boolean(update.online),mobile=Boolean(update.mobile),status=update.status||person.status;
    if(Boolean(person.online)===online&&Boolean(person.mobile)===mobile&&person.status===status)return person;
    changed=true;
    return {...person,online,mobile,status};
  });
  return changed?next:people;
}

export function presenceBatch(apply,delay=PRESENCE_DELAY,{later=setTimeout,cancel=clearTimeout}={}){
  let changes=new Map(),timer=null;
  const flush=()=>{timer=null;const ready=changes;changes=new Map();if(ready.size)apply(ready)};
  return {
    add(message){
      if(message?.userId==null)return;
      changes.set(sameId(message.userId),{online:message.online,mobile:message.mobile,status:message.status});
      timer??=later(flush,delay);
    },
    stop(){if(timer!==null)cancel(timer);timer=null;changes=new Map()},
  };
}

export const knowsAnyone=(people,changes)=>people.some(person=>changes.has(sameId(person.userId??person.id)));
