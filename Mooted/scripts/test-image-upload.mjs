import {optimiseUploadedFile} from '../src/media-optimisation.js';
import assert from 'node:assert/strict'
import crypto from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import vm from 'node:vm'
import sharp from 'sharp'

// Exercise the server's helper without starting the app or touching its database.
const source=await fs.promises.readFile(new URL('../server.js',import.meta.url),'utf8')
const helper=source.slice(source.indexOf('const compressCommunityImage='),source.indexOf('\nconst beginRegistration='))
const communityUploadDir=await fs.promises.mkdtemp(path.join(os.tmpdir(),'mooted-image-upload-'))
const compress=vm.runInNewContext(`${helper}\ncompressCommunityImage`,{optimiseUploadedFile,crypto,fs,path,sharp,communityUploadDir})
try{
  for(const format of ['png','jpeg','webp','gif']){
    for(const options of [{},{emoji:true},{banner:true}]){
      const input=path.join(communityUploadDir,`input.${format}`)
      await sharp({create:{width:80,height:60,channels:4,background:'#7349ff'}})[format]().toFile(input)
      const output=await compress({filename:path.basename(input),size:fs.statSync(input).size,path:input,mimetype:`image/${format}`},options)
      assert.ok(fs.existsSync(output.path),'Output must exist')
      const metadata=await sharp(await fs.promises.readFile(output.path)).metadata()
      assert.equal(metadata.width,80)
      assert.equal(metadata.height,60)
      assert.ok(fs.statSync(output.path).size<=output.size)
      await fs.promises.rm(output.path)
    }
  }
  console.log('Passed 12 image upload processing and cleanup checks.')
}finally{
  await fs.promises.rm(communityUploadDir,{recursive:true,force:true})
}
