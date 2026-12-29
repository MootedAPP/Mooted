import fs from 'node:fs';
// Original 32px sprites. Every mark stays on the pixel grid.
const palettes={gem:['#d4f6ff','#86d3ec','#459bbf','#2c628c'],crown:['#fff2b0','#e9c56a','#b8873f','#78552f'],leaf:['#d0e7a0','#97bf59','#638940','#3b592e'],bolt:['#fff3b4','#e7c75e','#b49342','#79632f'],snail:['#f0c99a','#c99060','#96603e','#613f32'],bee:['#fff1ad','#edc563','#be8f38','#7e5b2d'],flower:['#ffd6f4','#de91c5','#ad5e9b','#713f6b'],star:['#fff1ad','#e6c269','#b78c43','#795b32'],heart:['#ffd3e6','#ec99bd','#c36595','#843f68'],skull:['#eef0f4','#bec4d1','#8993a6','#586477'],clover:['#bae9ad','#7bbe77','#4d8e55','#31623f'],frog:['#d6eab1','#8ebc75','#5c905c','#3b6247'],dog:['#f5d29c','#c99a68','#996d4a','#614938']};
const names=Object.keys(palettes),out='public/server-tag-badges';fs.mkdirSync(out,{recursive:true});
for(const name of names){const pixels=Array.from({length:32},()=>Array(32).fill(null)),p=palettes[name];
const put=(x,y,c)=>{if(x>=0&&x<32&&y>=0&&y<32)pixels[y][x]=c};
const shade=(x,y)=>p[Math.min(3,Math.max(0,Math.floor((x+y-10)/12)))];
const poly=(points,color)=>{for(let y=0;y<32;y++)for(let x=0;x<32;x++){let inside=false;for(let i=0,j=points.length-1;i<points.length;j=i++){let a=points[i],b=points[j];if((a[1]>y+.5)!==(b[1]>y+.5)&&(x+.5)<(b[0]-a[0])*(y+.5-a[1])/(b[1]-a[1])+a[0])inside=!inside}if(inside)put(x,y,typeof color==='function'?color(x,y):color||shade(x,y))}};
const rect=(x,y,w,h,c)=>{for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)put(i,j,c)};
const oval=(cx,cy,rx,ry,c)=>{for(let y=0;y<32;y++)for(let x=0;x<32;x++)if(((x-cx)/rx)**2+((y-cy)/ry)**2<=1)put(x,y,c||shade(x,y))};
const line=(x,y,xx,yy,c,w=1)=>{const n=Math.max(Math.abs(xx-x),Math.abs(yy-y));for(let i=0;i<=n;i++)rect(Math.round(x+(xx-x)*i/n),Math.round(y+(yy-y)*i/n),w,w,c)};
const ink='#34313e';
if(name==='gem'){poly([[8,6],[23,6],[29,14],[16,28],[3,14]]);poly([[8,6],[13,6],[9,14],[3,14]],p[0]);poly([[13,6],[19,6],[23,14],[9,14]],p[1]);poly([[9,14],[23,14],[16,28]],p[2]);line(4,14,28,14,p[3]);line(13,7,9,13,p[0]);line(10,15,15,25,p[0]);rect(7,9,3,2,'#effcff')}
if(name==='crown'){poly([[4,8],[10,13],[16,5],[22,13],[28,8],[25,26],[7,26]]);rect(7,22,18,3,p[3]);rect(8,22,16,1,p[0]);poly([[16,13],[19,17],[16,21],[13,17]],'#ba679d');rect(15,14,2,2,'#efb2d1');rect(8,16,2,3,p[0]);rect(23,16,2,3,p[0]);oval(4,7,1,1,p[0]);oval(16,4,1,1,p[0]);oval(28,7,1,1,p[0])}
if(name==='leaf'){poly([[5,24],[4,16],[8,9],[16,6],[28,5],[26,16],[20,24],[11,26]]);line(5,28,22,11,p[3],2);line(11,21,10,14,p[2]);line(15,17,22,17,p[2]);line(9,11,17,8,p[0]);rect(7,13,2,4,p[0])}
if(name==='bolt'){poly([[18,3],[7,18],[15,18],[11,29],[27,12],[18,12],[23,3]]);line(18,5,10,16,p[0]);line(17,18,14,24,p[3]);rect(17,13,6,2,p[0])}
if(name==='heart'){poly([[3,10],[7,6],[12,6],[16,10],[20,6],[25,6],[29,10],[29,17],[16,29],[3,17]]);line(6,10,10,9,p[0],2);rect(5,12,2,4,p[0]);line(19,23,26,17,p[3]);rect(21,8,3,1,p[0])}
if(name==='star'){poly([[16,3],[20,11],[29,12],[22,19],[24,28],[16,23],[7,28],[9,19],[2,12],[12,11]]);line(15,7,13,13,p[0],2);line(5,13,11,15,p[0]);line(20,21,22,25,p[3]);rect(15,15,2,2,p[1])}
if(name==='skull'){oval(16,14,11,10);rect(10,20,13,6,p[2]);rect(11,20,10,4,p[1]);oval(11,15,3,3,ink);oval(21,15,3,3,ink);poly([[16,17],[19,21],[14,21]],p[3]);rect(13,23,1,3,ink);rect(17,23,1,3,ink);rect(7,9,3,3,p[0]);line(11,6,19,6,p[0]);rect(23,17,2,3,p[3])}
if(name==='clover'){line(16,16,20,28,p[3],2);for(const [x,y] of [[10,10],[22,10],[10,21],[22,21]]){oval(x,y,6,6);rect(x-3,y-3,2,2,p[0])}line(11,11,21,21,p[2]);line(21,11,11,21,p[2]);rect(15,15,3,3,p[1])}
if(name==='flower'){line(16,18,16,29,'#518451',2);poly([[16,26],[7,21],[9,27],[16,29]],'#6da367');for(let i=0;i<5;i++){const a=i*Math.PI*2/5-Math.PI/2;oval(Math.round(16+7*Math.cos(a)),Math.round(14+7*Math.sin(a)),5,5)}oval(16,14,5,5,'#b18c50');oval(16,13,3,3,'#f0d78b');rect(14,12,2,1,'#fff1b9')}
if(name==='bee'){oval(12,7,5,4,'#d6e4ed');oval(21,7,5,4,'#aebed4');line(15,5,15,10,'#f4f8ff');oval(16,18,9,9);rect(10,11,3,14,ink);rect(18,11,3,15,ink);oval(24,16,4,5,p[1]);rect(25,14,2,2,ink);line(7,17,4,15,ink);line(23,11,25,8,ink);rect(12,10,3,2,p[0]);rect(14,24,3,2,p[3])}
if(name==='snail'){oval(14,16,9,9);oval(14,16,6,6,p[3]);oval(13,15,4,4,p[1]);oval(14,16,2,2,p[3]);line(7,12,9,9,p[0],2);poly([[5,24],[22,24],[23,15],[29,15],[29,27],[8,28],[4,26]],'#a8b66d');line(24,16,24,11,ink);line(28,16,29,11,ink);rect(23,10,2,2,'#e6edbc');rect(28,10,2,2,'#e6edbc');rect(24,10,1,1,ink);rect(29,10,1,1,ink);line(9,26,26,26,'#71804d')}
if(name==='frog'){oval(16,20,12,8);oval(9,11,6,6);oval(23,11,6,6);rect(7,8,5,6,'#e9e8bf');rect(21,8,5,6,'#e9e8bf');rect(9,9,2,4,ink);rect(22,9,2,4,ink);oval(16,22,9,4,'#b5cc8d');line(9,21,23,21,p[3]);rect(6,19,2,2,'#c7a588');rect(25,19,2,2,'#c7a588');rect(7,6,3,1,p[0])}
if(name==='dog'){poly([[5,5],[12,8],[21,8],[27,5],[29,17],[24,25],[8,25],[3,16]]);poly([[5,6],[10,9],[7,18],[3,15]],p[3]);poly([[26,6],[22,9],[25,18],[29,15]],p[3]);oval(16,22,9,6,'#ead6b1');rect(9,13,3,4,ink);rect(21,13,3,4,ink);rect(9,13,1,1,'#fff5d8');rect(21,13,1,1,'#fff5d8');poly([[13,19],[19,19],[18,22],[15,22]],ink);line(16,22,16,24,p[3]);rect(16,25,3,3,'#cc8897');rect(12,8,5,2,p[0])}
// A one-pixel silhouette makes small badges readable on either theme.
const copy=pixels.map(row=>row.slice());for(let y=0;y<32;y++)for(let x=0;x<32;x++)if(copy[y][x])for(const [dx,dy]of [[1,0],[-1,0],[0,1],[0,-1]])if(x+dx>=0&&x+dx<32&&y+dy>=0&&y+dy<32&&!copy[y+dy][x+dx])pixels[y+dy][x+dx]=ink;
// Centre the visible silhouette, rather than its original drawing coordinates.
let minX=32,minY=32,maxX=0,maxY=0;for(let y=0;y<32;y++)for(let x=0;x<32;x++)if(pixels[y][x]){minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y)}const dx=Math.floor((32-(maxX-minX+1))/2)-minX,dy=Math.floor((32-(maxY-minY+1))/2)-minY;let body='';for(let y=0;y<32;y++)for(let x=0;x<32;x++)if(pixels[y][x])body+='<rect x="'+(x+dx)+'" y="'+(y+dy)+'" width="1" height="1" fill="'+pixels[y][x]+'"/>';fs.writeFileSync(out+'/'+name+'.svg','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" shape-rendering="crispEdges">'+body+'</svg>');
}
console.log('Built '+names.length+' centred pixel-art server badges.');
