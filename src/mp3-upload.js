import {open} from 'node:fs/promises';

export async function hasMp3Frame(path,size){
  const file=await open(path,'r');
  try{
    const head=Buffer.alloc(10);
    if((await file.read(head,0,10,0)).bytesRead<4)return false;
    let frame=head;
    if(head.toString('ascii',0,3)==='ID3'){
      const tagSize=head.subarray(6,10);
      if(head[3]<2||head[3]>4||tagSize.some(byte=>byte>127))return false;
      const footer=head[3]===4&&(head[5]&16)?10:0;
      const offset=10+tagSize.reduce((total,byte)=>total*128+byte,0)+footer;
      if(offset+4>size)return false;
      frame=Buffer.alloc(4);
      if((await file.read(frame,0,4,offset)).bytesRead!==4)return false;
    }
    const version=(frame[1]>>3)&3,layer=(frame[1]>>1)&3,bitrate=frame[2]>>4,sampleRate=(frame[2]>>2)&3;
    return frame[0]===255&&(frame[1]&224)===224&&version!==1&&layer===1&&bitrate!==15&&sampleRate!==3;
  }finally{
    await file.close();
  }
}
