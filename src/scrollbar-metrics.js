export function scrollbarMetrics(viewHeight,contentHeight,railHeight,scrollTop){
  const max=Math.max(0,contentHeight-viewHeight),scroll=Math.max(0,Math.min(max,scrollTop))
  const normalHeight=Math.min(railHeight,Math.max(28,railHeight*viewHeight/Math.max(1,contentHeight)))
  const progress=max?scroll/max:0,edge=Math.min(progress,1-progress)
  const squish=Math.max(0,1-edge/0.1)
  const height=Math.min(railHeight,Math.max(Math.min(18,railHeight),normalHeight*(1-0.3*squish)))
  return {height,top:(railHeight-height)*progress,max,scroll}
}
