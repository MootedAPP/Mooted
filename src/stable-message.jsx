import React from 'react';
// Keep event handlers current without invalidating expensive message contents.
export function stableMessage(Component,callbackKeys){
 const Content=React.memo(Component);
 return function MessageBoundary(props){
  const latest=React.useRef(props);latest.current=props;
  const handlers=React.useMemo(()=>Object.fromEntries(callbackKeys.map(key=>[key,(...args)=>latest.current[key]?.(...args)])),[]);
  const values={...props};for(const key of callbackKeys)values[key]=typeof props[key]==='function'?handlers[key]:props[key];
  return <Content {...values}/>;
 };
}
