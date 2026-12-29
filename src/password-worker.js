// Worker thread for src/password-hashing.js: runs bcryptjs off the main thread.
import {parentPort} from 'node:worker_threads';
import bcrypt from 'bcryptjs';

parentPort.on('message',({id,operation,password,value})=>{
  try{
    const result=operation==='hash'?bcrypt.hashSync(password,value):bcrypt.compareSync(password,value);
    parentPort.postMessage({id,result});
  }catch(error){
    parentPort.postMessage({id,error:String(error?.message||error)});
  }
});
