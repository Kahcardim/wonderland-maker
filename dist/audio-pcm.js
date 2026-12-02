// Interleaved PCM16 bounds the optional five-minute audio buffer to 57.6 MB.
export function pcm16Stereo(buffer){
 const left=buffer.getChannelData(0),right=buffer.numberOfChannels>1?buffer.getChannelData(1):left,bytes=new ArrayBuffer(buffer.length*4),view=new DataView(bytes);
 for(let i=0;i<buffer.length;i++)for(let c=0;c<2;c++){const v=(c?right:left)[i],safe=Number.isFinite(v)?Math.max(-1,Math.min(1,v)):0;view.setInt16((i*2+c)*2,Math.round(safe*(safe<0?32768:32767)),true);}return bytes;
}
export async function hasNativeAac(){try{if(typeof AudioEncoder==='undefined')return false;return !!(await AudioEncoder.isConfigSupported({codec:'mp4a.40.2',sampleRate:48000,numberOfChannels:2,bitrate:192000})).supported;}catch{return false;}}
export class LocalMp4Audio{
 constructor(signal){this.worker=new Worker(new URL('./mp4-audio-worker.js',import.meta.url),{type:'module'});this.pending=new Map();this.seq=0;this.closed=false;this.signal=signal;this.abort=()=>this.close(new DOMException('Exportação cancelada','AbortError'));signal.addEventListener('abort',this.abort,{once:true});this.worker.onmessage=({data})=>{const item=this.pending.get(data.id);if(!item)return;this.pending.delete(data.id);data.error?item.reject(Error(data.error)):item.resolve(data.result);};this.worker.onerror=e=>this.close(Error(e.message||'O módulo de áudio não carregou.'));if(signal.aborted)this.abort();}
 request(type,data={},transfer=[]){if(this.closed)return Promise.reject(new DOMException('Exportação cancelada','AbortError'));return new Promise((resolve,reject)=>{const id=this.seq++;this.pending.set(id,{resolve,reject});this.worker.postMessage({id,type,...data},transfer);});}
 init(){return this.request('init');}
 add(buffer){const bytes=pcm16Stereo(buffer);return this.request('append',{buffer:bytes},[bytes]);}
 finish(buffer,duration){return this.request('finish',{buffer,duration},[buffer]);}
 close(error=Error('Módulo de áudio encerrado.')){if(this.closed)return;this.closed=true;this.signal.removeEventListener('abort',this.abort);this.worker.terminate();for(const p of this.pending.values())p.reject(error);this.pending.clear();}
}
