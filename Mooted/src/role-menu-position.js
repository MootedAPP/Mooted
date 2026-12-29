// onProfile: the plus is on a profile, where it sits at the end of the row with the roles below it to the left.
export function roleMenuPosition(rect,roleCount,width,height,onProfile=false){
 const menuWidth=Math.min(270,width-24),desired=Math.min(380,58+Math.max(1,roleCount)*48);
 // Straight to the right of the plus, a little narrower when the window ends soon after it, so the roles stay in view.
 const room=onProfile?width-rect.right-20:0;
 if(width>=768&&room>=190){
  const maxHeight=Math.min(desired,height-24);
  return {left:rect.right+8,top:Math.max(12,Math.min(rect.top-8,height-maxHeight-12)),maxHeight,width:Math.min(menuWidth,room)};
 }
 const below=height-rect.bottom-18,above=rect.top-18;
 const opensBelow=below>=Math.min(desired,150)||below>=above;
 const maxHeight=Math.max(0,Math.min(desired,opensBelow?below:above));
 return {left:Math.max(12,Math.min(onProfile?rect.left:rect.right-menuWidth,width-menuWidth-12)),top:opensBelow?rect.bottom+5:Math.max(12,rect.top-maxHeight-5),maxHeight};
}
