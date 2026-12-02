import createFFmpegCore from './vendor/ffmpeg/ffmpeg-core.js';
let core,stream,position=0;
self.onmessage=async({data:{id,type,buffer,duration}})=>{try{let result;
 if(type==='init'){
  const parts=await Promise.all(['core-part-1.bin','core-part-2.bin','core-part-3.bin','core-part-4.bin'].map(async name=>{const r=await fetch(new URL('./vendor/ffmpeg/'+name,import.meta.url));if(!r.ok)throw Error('Não foi possível carregar o módulo local de áudio.');return new Uint8Array(await r.arrayBuffer());}));
  const wasmBinary=new Uint8Array(parts.reduce((n,p)=>n+p.length,0));let at=0;for(const p of parts){wasmBinary.set(p,at);at+=p.length;}
  core=await createFFmpegCore({wasmBinary});core.setLogger(()=>{});stream=core.FS.open('mix.pcm','w');result=true;
 }else if(type==='append'){const bytes=new Uint8Array(buffer);core.FS.write(stream,bytes,0,bytes.length,position);position+=bytes.length;result=true;
 }else if(type==='finish'){
  core.FS.close(stream);stream=null;core.FS.writeFile('video.mp4',new Uint8Array(buffer),{canOwn:true});core.setTimeout(60000);
  const code=core.exec('-i','video.mp4','-f','s16le','-ar','48000','-ac','2','-i','mix.pcm','-map','0:v:0','-map','1:a:0','-c:v','copy','-c:a','aac','-b:a','192k','-t',String(duration),'-movflags','+faststart','final.mp4');
  if(code!==0)throw Error('O módulo local não conseguiu finalizar o áudio MP4.');
  const bytes=core.FS.readFile('final.mp4');result=bytes.buffer;self.postMessage({id,result},[result]);return;
 }else throw Error('Operação de áudio desconhecida.');
 self.postMessage({id,result});
 }catch(e){self.postMessage({id,error:e.message||String(e)});}};
