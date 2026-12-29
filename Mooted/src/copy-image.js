export async function copyImagePixels(src){
 if(!navigator.clipboard?.write||typeof ClipboardItem==='undefined')throw Error('This browser cannot copy images. Use Download instead.');
 const png=(async()=>{const response=await fetch(src);if(!response.ok)throw Error('Image unavailable.');const blob=await response.blob();if(blob.type==='image/png')return blob;const bitmap=await createImageBitmap(blob);try{const canvas=document.createElement('canvas');canvas.width=bitmap.width;canvas.height=bitmap.height;canvas.getContext('2d').drawImage(bitmap,0,0);return await new Promise((resolve,reject)=>canvas.toBlob(result=>result?resolve(result):reject(Error('Could not copy image.')),'image/png'))}finally{bitmap.close()}})();
 await navigator.clipboard.write([new ClipboardItem({'image/png':png})]);
}
