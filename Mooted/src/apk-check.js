// Reads an Android APK and proves who signed it, the way a phone does before installing: every byte of the file must match
// the digests in its signature (APK Signature Scheme v2 or v3), and the signature must come from the expected certificate.
import crypto from 'node:crypto';
import zlib from 'node:zlib';

const SCHEMES=new Map([[0x7109871a,2],[0xf05368c0,3],[0x1b93ad61,3]]);
const pss={padding:crypto.constants.RSA_PKCS1_PSS_PADDING};
const ALGORITHMS=new Map([
  [0x0101,{hash:'sha256',...pss,saltLength:32}],[0x0102,{hash:'sha512',...pss,saltLength:64}],
  [0x0103,{hash:'sha256'}],[0x0104,{hash:'sha512'}],[0x0201,{hash:'sha256'}],[0x0202,{hash:'sha512'}],
]);
const CHUNK=1024*1024,MAX_MANIFEST=4*1024*1024;
const fail=message=>{throw Object.assign(new Error(message),{apk:true})};
const uint32=value=>{const bytes=Buffer.alloc(4);bytes.writeUInt32LE(value);return bytes};

// Android's signature data is a nest of "length, then that many bytes".
function reader(buffer){
  let at=0;
  const take=size=>{if(size>buffer.length-at)fail('The signature is damaged.');const part=buffer.subarray(at,at+size);at+=size;return part};
  const number=()=>take(4).readUInt32LE(0),block=()=>take(number());
  return {number,block,rest:()=>take(buffer.length-at),more:()=>at<buffer.length};
}
const blocks=buffer=>{const source=reader(buffer),list=[];while(source.more())list.push(source.block());return list};

function zipLayout(apk){
  for(let at=apk.length-22;at>=Math.max(0,apk.length-22-65535);at--){
    if(apk.readUInt32LE(at)!==0x06054b50||at+22+apk.readUInt16LE(at+20)!==apk.length)continue;
    const size=apk.readUInt32LE(at+12),start=apk.readUInt32LE(at+16);
    if(start+size!==at)break;
    return {start,end:at,entries:apk.readUInt16LE(at+10)};
  }
  fail('This is not an APK file, or the download was cut short.');
}

function signingBlock(apk,directory){
  const end=directory.start;
  if(end<32||apk.toString('latin1',end-16,end)!=='APK Sig Block 42')fail('This APK is not signed. Build it with the signing key in place.');
  const size=Number(apk.readBigUInt64LE(end-24)),start=end-size-8;
  if(!(size>=24)||start<0||Number(apk.readBigUInt64LE(start))!==size)fail('The signature is damaged.');
  const found=[];
  for(let at=start+8;at<end-24;){
    const length=Number(apk.readBigUInt64LE(at));
    if(length<4||at+8+length>end-24)fail('The signature is damaged.');
    const scheme=SCHEMES.get(apk.readUInt32LE(at+8));
    if(scheme)found.push({scheme,value:apk.subarray(at+12,at+8+length)});
    at+=8+length;
  }
  return {start,found};
}

function contentDigest(apk,directory,blockStart,hash){
  const ending=Buffer.from(apk.subarray(directory.end));ending.writeUInt32LE(blockStart,16);
  const digests=[];
  for(const section of [apk.subarray(0,blockStart),apk.subarray(directory.start,directory.end),ending])
    for(let at=0;at<section.length;at+=CHUNK){
      const chunk=section.subarray(at,at+CHUNK);
      digests.push(crypto.createHash(hash).update(Buffer.from([0xa5])).update(uint32(chunk.length)).update(chunk).digest());
    }
  return crypto.createHash(hash).update(Buffer.from([0x5a])).update(uint32(digests.length)).update(Buffer.concat(digests)).digest();
}

function checkSigner(signer,scheme,trusted,digestOf){
  const source=reader(signer),signed=source.block();
  if(scheme===3){source.number();source.number()}
  const signatures=blocks(source.block()),publicKey=source.block();
  const content=reader(signed),digests=new Map(blocks(content.block()).map(item=>{const part=reader(item);return [part.number(),part.block()]}));
  const certificate=blocks(content.block())[0];
  if(!certificate||!trusted.has(crypto.createHash('sha256').update(certificate).digest('hex')))fail('This APK is signed with a different key, so phones would refuse it as an update. Build it with Mooted’s own signing key.');
  const key=new crypto.X509Certificate(certificate).publicKey;
  if(!key.export({type:'spki',format:'der'}).equals(publicKey))fail('The signature is damaged.');
  let proven=0;
  for(const item of signatures){
    const part=reader(item),id=part.number(),signature=part.block(),algorithm=ALGORITHMS.get(id);
    if(!algorithm)continue;
    const {hash,...options}=algorithm;
    if(!crypto.verify(hash,signed,{key,...options},signature))fail('The signature does not match this APK.');
    if(!digests.get(id)?.equals(digestOf(hash)))fail('This APK was changed or damaged after it was signed.');
    proven++;
  }
  if(!proven)fail('This APK is signed in a way Mooted cannot check.');
}

function manifestOf(apk,directory){
  for(let at=directory.start,left=directory.entries;left>0;left--){
    if(at+46>directory.end||apk.readUInt32LE(at)!==0x02014b50)break;
    const name=apk.readUInt16LE(at+28),size=46+name+apk.readUInt16LE(at+30)+apk.readUInt16LE(at+32);
    if(apk.toString('utf8',at+46,at+46+name)==='AndroidManifest.xml'){
      const method=apk.readUInt16LE(at+10),packed=apk.readUInt32LE(at+20),local=apk.readUInt32LE(at+42);
      const from=local+30+apk.readUInt16LE(local+26)+apk.readUInt16LE(local+28),data=apk.subarray(from,from+packed);
      return method===0?data:zlib.inflateRawSync(data,{maxOutputLength:MAX_MANIFEST});
    }
    at+=size;
  }
  fail('This APK has no Android manifest.');
}

function strings(xml,at){
  const count=xml.readUInt32LE(at+8),utf8=Boolean(xml.readUInt32LE(at+16)&0x100),base=at+xml.readUInt32LE(at+20),first=at+xml.readUInt16LE(at+2);
  return index=>{
    if(index>=count)return '';
    let from=base+xml.readUInt32LE(first+index*4);
    if(!utf8){
      let length=xml.readUInt16LE(from);from+=2;
      if(length&0x8000){length=(length&0x7fff)*65536+xml.readUInt16LE(from);from+=2}
      return xml.toString('utf16le',from,from+length*2);
    }
    from+=xml[from]&0x80?2:1; // the length in characters, which is not needed
    let length=xml[from++];
    if(length&0x80)length=(length&0x7f)*256+xml[from++];
    return xml.toString('utf8',from,from+length);
  };
}

// The package name and version, from the first tag of Android's packed XML.
function packageOf(xml){
  let text;
  for(let at=8;at+8<=xml.length;){
    const type=xml.readUInt16LE(at),size=xml.readUInt32LE(at+4);
    if(size<8)break;
    if(type===0x0001)text=strings(xml,at);
    if(type===0x0102&&text){
      const values={},start=at+16+xml.readUInt16LE(at+24),step=xml.readUInt16LE(at+26);
      for(let index=0;index<xml.readUInt16LE(at+28);index++){
        const item=start+index*step,data=xml.readUInt32LE(item+16);
        values[text(xml.readUInt32LE(item+4))]=xml[item+15]===0x03?text(data):data;
      }
      return {packageName:values.package,versionCode:values.versionCode,version:values.versionName};
    }
    at+=size;
  }
  fail('This APK’s Android manifest could not be read.');
}

// {packageName, version, versionCode} of an APK signed by one of the certificates; throws an error that can be shown to staff.
export function checkApk(apk,{packageName,fingerprints}){
  try{
    const directory=zipLayout(apk),{start,found}=signingBlock(apk,directory),trusted=new Set(fingerprints.map(item=>item.replaceAll(':','').toLowerCase()));
    if(!found.length)fail('This APK is not signed in a way current phones accept.');
    const known={},digestOf=hash=>known[hash]??=contentDigest(apk,directory,start,hash);
    for(const {scheme,value} of found){
      const signers=blocks(reader(value).block());
      if(!signers.length)fail('This APK is not signed.');
      for(const signer of signers)checkSigner(signer,scheme,trusted,digestOf);
    }
    const details=packageOf(manifestOf(apk,directory));
    if(details.packageName!==packageName)fail(`This is a different app (${String(details.packageName).slice(0,80)}), not Mooted.`);
    if(!/^\d+\.\d+\.\d+$/.test(details.version)||!Number.isSafeInteger(details.versionCode)||details.versionCode<1)fail('The app needs a version like 1.0.1 and a version code.');
    return details;
  }catch(error){
    if(error.apk)throw error;
    fail('This APK could not be read. It may be damaged.');
  }
}
