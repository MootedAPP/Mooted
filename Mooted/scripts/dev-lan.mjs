import {execFileSync,spawn} from 'node:child_process'
import {networkInterfaces,tmpdir} from 'node:os'
import {mkdtempSync,rmSync} from 'node:fs'
import path from 'node:path'
import net from 'node:net'

const address=Object.values(networkInterfaces()).flat().find(item=>item?.family==='IPv4'&&!item.internal)?.address
if(!address)throw new Error('No private network address was found. Connect this Mac to your home network and try again.')

const certificateDirectory=mkdtempSync(path.join(tmpdir(),'mooted-lan-'))
const keyPath=path.join(certificateDirectory,'key.pem')
const certificatePath=path.join(certificateDirectory,'certificate.pem')
execFileSync('openssl',['req','-x509','-newkey','rsa:2048','-sha256','-nodes','-days','7','-subj','/CN=Mooted local development','-addext',`subjectAltName=DNS:localhost,IP:127.0.0.1,IP:${address}`,'-keyout',keyPath,'-out',certificatePath],{stdio:'ignore'})

const optimized=!process.argv.includes('--dev');
if(optimized){console.log('Building the optimized mobile app…');execFileSync(process.execPath,['node_modules/vite/bin/vite.js','build'],{stdio:'inherit'})}
const environment={...process.env,MOOTED_LAN:'1',MOOTED_TLS_KEY:keyPath,MOOTED_TLS_CERT:certificatePath}
const backendRunning=await new Promise(resolve=>{const connection=net.createConnection({host:'127.0.0.1',port:4173});connection.once('connect',()=>{connection.destroy();resolve(true)});connection.once('error',()=>resolve(false));connection.setTimeout(500,()=>{connection.destroy();resolve(false)})})
const server=backendRunning?null:spawn(process.execPath,['--watch','server.js'],{stdio:'inherit',env:environment})
const vite=spawn(path.join(process.cwd(),'node_modules','.bin','vite'),[...(optimized?['preview']:[]),'--host','0.0.0.0','--port','5173'],{stdio:'inherit',env:environment})
console.log(`\nMooted Wi-Fi: https://${address}:5173`)
console.log(optimized?'Serving the optimized app (use --dev for live editing).':'Live editing enabled.');
console.log('Open that address on another device connected to the same home network.')
console.log('The temporary development certificate must be accepted before microphone access can work.\n')
if(backendRunning)console.log('Reusing the Mooted backend already running on port 4173.\n')

const stop=signal=>{server?.kill(signal);vite.kill(signal);rmSync(certificateDirectory,{recursive:true,force:true})}
process.on('SIGINT',()=>stop('SIGINT'))
process.on('SIGTERM',()=>stop('SIGTERM'))
process.on('exit',()=>rmSync(certificateDirectory,{recursive:true,force:true}))
