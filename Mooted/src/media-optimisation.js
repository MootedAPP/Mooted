import sharp from 'sharp';
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import ffmpegStatic from 'ffmpeg-static';
import ffprobeStatic from 'ffprobe-static';
const run=promisify(execFile),ffmpeg=process.env.MOOTED_FFMPEG_PATH||ffmpegStatic,ffprobe=process.env.MOOTED_FFPROBE_PATH||ffprobeStatic.path;
let active=0;const queue=[];
async function limited(work){if(active>=2&&queue.length>=8)return null;if(active>=2)await new Promise(resolve=>queue.push(resolve));else active++;try{return await work()}finally{const next=queue.shift();if(next)next();else active--}}
// FFmpeg parses attacker-supplied files, so every run is bounded (time, output buffer, hard kill) and every input is opened
// with the file protocol only and the demuxers of the accepted upload types (MP4/MOV, WebM/Matroska, Ogg): a playlist or
// concat file disguised as a video can never open other files, URLs or devices.
const options={windowsHide:true,timeout:90000,killSignal:'SIGKILL',maxBuffer:2*1024*1024};
const mediaInput=file=>['-protocol_whitelist','file','-format_whitelist','mov,matroska,webm,ogg','-i','file:'+path.resolve(file)];
// Larger pictures and videos are kept as uploaded: a lossless WebP pass costs about 9 bytes of memory per pixel.
const maxOptimisedPixels=32e6,maxVideoPixels=3840*2160,maxVideoSeconds=300;
const smaller=(next,original)=>next<original*.92;
// Attachment pixels are never resized. Lossless encoding protects screenshots,
// small type, alpha and line art without trying to guess which images contain text.
export async function optimiseImage(input,{resize}={}){
 return limited(async()=>{
  const metadata=await sharp(input,{animated:true,limitInputPixels:64e6}).metadata();
  const pages=metadata.pages||1,animated=pages>1;
  if((metadata.width||0)*(metadata.pageHeight||metadata.height||0)*pages>maxOptimisedPixels)return null;
  let pipeline=sharp(input,{animated,limitInputPixels:maxOptimisedPixels}).rotate();
  if(resize)pipeline=pipeline.resize(resize.width,resize.height,{fit:'cover',position:'centre',withoutEnlargement:true});
  const lossless=await pipeline.clone().webp({lossless:true,effort:6}).toBuffer();
  let data=lossless;
  // Photos already use JPEG: choose high-quality WebP only if it is materially
  // smaller. PNGs, screenshots, WebP and GIFs always use the lossless candidate.
  if(metadata.format==='jpeg'&&!animated){const photo=await pipeline.clone().webp({quality:95,effort:6,smartSubsample:true,alphaQuality:100}).toBuffer();if(photo.length<lossless.length)data=photo}
  const result=await sharp(data,{animated:true}).metadata();
  if(animated&&(result.pages!==pages||JSON.stringify(result.delay)!==JSON.stringify(metadata.delay)||result.loop!==metadata.loop))return null;
  if(!resize&&!smaller(data.length,input.length))return null;
  return {data,extension:'.webp',mimetype:'image/webp',animated};
 });
}
export async function probe(file){const {stdout}=await run(ffprobe,['-v','error','-probesize','10M','-analyzeduration','10M',...mediaInput(file),'-show_streams','-show_format','-of','json'],options);return JSON.parse(stdout)}
export function canOptimiseVideo(info){const streams=info.streams||[],video=streams.filter(s=>s.codec_type==='video');return video.length===1&&streams.every(s=>['video','audio'].includes(s.codec_type))&&video[0].pix_fmt==='yuv420p'&&!['smpte2084','arib-std-b67'].includes(video[0].color_transfer)&&!video[0].tags?.rotate&&!video[0].side_data_list?.length&&!(Number(video[0].width)*Number(video[0].height)>maxVideoPixels)&&Number(info.format?.duration)>0&&Number(info.format.duration)<=maxVideoSeconds&&streams.filter(s=>s.codec_type==='audio').every(s=>['aac','mp3','alac'].includes(s.codec_name))}
async function optimiseVideo(file){
 return limited(async()=>{
  const info=await probe(file.path);if(!canOptimiseVideo(info))return null;
  const destination=path.join(path.dirname(file.path),'optimised-'+crypto.randomBytes(12).toString('hex')+'.mp4');
  try{
   await run(ffmpeg,['-nostdin','-nostats','-hide_banner','-loglevel','error',...mediaInput(file.path),'-map','0:v:0','-map','0:a?',...(info.streams.find(s=>s.codec_type==='video').codec_name==='av1'?['-c:v','libaom-av1','-crf','16','-b:v','0','-cpu-used','6','-row-mt','1']:['-c:v','libx264','-crf','16','-preset','slow']),'-threads','2','-pix_fmt','yuv420p','-c:a','copy','-t',String(maxVideoSeconds),'-fs',String(file.size),'-movflags','+faststart','-y',destination],options);
   const stat=await fs.stat(destination);if(!smaller(stat.size,file.size))return null;
   const result=await probe(destination),before=info.streams.find(s=>s.codec_type==='video'),after=result.streams.find(s=>s.codec_type==='video');
   if(before.width!==after.width||before.height!==after.height||before.avg_frame_rate!==after.avg_frame_rate||Math.abs(Number(info.format.duration)-Number(result.format.duration))>.1)return null;
   // Compare the entire decoded video, not just its opening frame.
   const {stderr}=await run(ffmpeg,['-nostdin','-nostats','-hide_banner',...mediaInput(file.path),...mediaInput(destination),'-lavfi','[0:v:0][1:v:0]ssim','-an','-f','null','-'],options);
   const score=Number(stderr.match(/All:([\d.]+)/)?.[1]);if(!Number.isFinite(score)||score<.995)return null;
   return {data:await fs.readFile(destination),extension:'.mp4',mimetype:'video/mp4',animated:false};
  }finally{await fs.rm(destination,{force:true}).catch(()=>{})}
 });
}
// Failure, unsupported media and already-efficient files retain their originals.
// PDFs are deliberately never rewritten: text, signatures and forms stay intact.
export async function optimiseUploadedFile(file){
 if(!file)return file;
 try{
  const result=file.mimetype.startsWith('image/')?await optimiseImage(await fs.readFile(file.path)):file.mimetype.startsWith('video/')?await optimiseVideo(file):null;
  if(!result)return file;
  const filename=path.basename(file.filename,path.extname(file.filename))+result.extension,destination=path.join(path.dirname(file.path),filename);
  if(destination===file.path){const temporary=destination+'.'+crypto.randomBytes(8).toString('hex')+'.tmp';try{await fs.writeFile(temporary,result.data,{flag:'wx'});const backup=temporary+'.original';await fs.rename(destination,backup);try{await fs.rename(temporary,destination)}catch(error){await fs.rename(backup,destination);throw error}await fs.rm(backup,{force:true})}finally{await fs.rm(temporary,{force:true}).catch(()=>{})}}else{await fs.writeFile(destination,result.data,{flag:'wx'});try{await fs.rm(file.path,{force:true})}catch(error){await fs.rm(destination,{force:true});throw error}}
  Object.assign(file,{path:destination,filename,mimetype:result.mimetype,size:result.data.length,isAnimated:result.animated});
 }catch(error){console.warn('Upload optimisation skipped:',error.code||error.name)}
 return file;
}
