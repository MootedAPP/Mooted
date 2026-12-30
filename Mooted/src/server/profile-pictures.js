// Your avatar and banner.
import fs from 'node:fs';
import sharp from 'sharp';
import path from 'node:path';
import crypto from 'node:crypto';
import {refreshAvatarAccent} from '../avatar-accent.js';
import {PROFILE_BANNERS_ENABLED} from '../features.js';
import {defaultAvatarUrl} from '../default-avatars.js';

export function registerProfilePictures({
 db,app,publicUser,notifyProfileUpdated,requireUser,purgeDiscardedUploads,upload,communityBannerUpload,compressCommunityImage
}){
 // Profile pictures are served to anyone without a session, so the uploaded bytes are never stored as they are
 //. Every upload is decoded and written again in its real format: that drops EXIF/GPS and other
 // metadata, ignores the declared type, bounds the pixel count and refuses files that are not images. Animated
 // GIF and WebP stay animated.
 const avatarFormats={jpeg:['.jpg',image=>image.jpeg({quality:92,mozjpeg:true})],png:['.png',image=>image.png({compressionLevel:9})],webp:['.webp',image=>image.webp({quality:92,effort:4})],gif:['.gif',image=>image.gif()]}
 const reencodeAvatar=async file=>{
   const input=await fs.promises.readFile(file.path),metadata=await sharp(input,{animated:true,limitInputPixels:64e6}).metadata(),format=avatarFormats[metadata.format],pages=metadata.pages||1
   if(!format||(metadata.width||0)*(metadata.pageHeight||metadata.height||0)*pages>96e6)throw new Error('Unsupported profile picture')
   // rotate() applies the EXIF orientation before the metadata is dropped; sharp copies no metadata unless asked to.
   const data=await format[1](sharp(input,{animated:pages>1,limitInputPixels:96e6}).rotate().resize(2048,2048,{fit:'inside',withoutEnlargement:true}).timeout({seconds:30})).toBuffer()
   const filename=`${path.basename(file.filename,path.extname(file.filename))}-${crypto.randomBytes(6).toString('hex')}${format[0]}`,destination=path.join(path.dirname(file.path),filename)
   await fs.promises.writeFile(destination,data,{flag:'wx'})
   return {filename,path:destination}
 }
 app.post('/api/me/avatar',requireUser,(req,res)=>upload.single('avatar')(req,res,async error=>{
   if(error?.code==='LIMIT_FILE_SIZE')return res.status(413).json({error:'Profile pictures must be 3 MB or smaller.'})
   if(error)return res.status(400).json({error:'Choose a valid JPG, PNG, WebP or GIF image.'})
   if(!req.file)return res.status(400).json({error:'Choose a JPG, PNG, WebP or GIF image.'})
   let stored
   try{stored=await reencodeAvatar(req.file)}catch{return res.status(400).json({error:'Choose a valid JPG, PNG, WebP or GIF image.'})}finally{fs.rm(req.file.path,{force:true},()=>{})}
   const avatarUrl=`/uploads/${stored.filename}`
   db.prepare('UPDATE users SET avatar_url=? WHERE id=?').run(avatarUrl,req.user.id)
   purgeDiscardedUploads()
   try{await refreshAvatarAccent(db,req.user.id,stored.path)}catch{}
   const updated=db.prepare('SELECT * FROM users WHERE id=?').get(req.user.id)
   notifyProfileUpdated(updated)
   res.json({user:publicUser(updated)})
 }))

 app.post('/api/me/banner',requireUser,(req,res)=>{
   if(!PROFILE_BANNERS_ENABLED)return res.status(404).json({error:'Profile banners are not available.'})
   communityBannerUpload.single('banner')(req,res,async error=>{
     if(error)return res.status(error.code==='LIMIT_FILE_SIZE'?413:400).json({error:'Choose an image up to 8 MB.'})
     if(!req.file)return res.status(400).json({error:'Choose a JPG, PNG, WebP or GIF image.'})
     try{
       const image=await compressCommunityImage(req.file,{banner:true})
       const current=db.prepare('SELECT settings_json FROM users WHERE id=?').get(req.user.id)
       const settings=JSON.parse(current?.settings_json||'{}')
       settings.profileBannerUrl=`/community-uploads/${image.filename}`
       db.prepare('UPDATE users SET settings_json=? WHERE id=?').run(JSON.stringify(settings),req.user.id)
     }catch{
       fs.rm(req.file.path,{force:true},()=>{})
       return res.status(400).json({error:'That image could not be processed.'})
     }
     purgeDiscardedUploads()
     res.json({user:publicUser(db.prepare('SELECT * FROM users WHERE id=?').get(req.user.id))})
   })
 })
 app.delete('/api/me/banner',requireUser,(req,res)=>{
  const current=db.prepare('SELECT settings_json FROM users WHERE id=?').get(req.user.id)
  const settings=JSON.parse(current?.settings_json||'{}')
  delete settings.profileBannerUrl
  db.prepare('UPDATE users SET settings_json=? WHERE id=?').run(JSON.stringify(settings),req.user.id)
  purgeDiscardedUploads()
  res.status(204).end()
 })
 app.delete('/api/me/avatar',requireUser,async(req,res)=>{
   db.prepare("UPDATE users SET avatar_url=? WHERE id=?").run(defaultAvatarUrl(req.user.id),req.user.id)
   purgeDiscardedUploads()
   await refreshAvatarAccent(db,req.user.id)
   const updated=db.prepare('SELECT * FROM users WHERE id=?').get(req.user.id);notifyProfileUpdated(updated)
   res.status(204).end()
 })
}
