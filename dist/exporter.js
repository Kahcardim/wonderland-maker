import {sourceAt} from './edit-tools.js?v=0.5.2';
import {renderAudioBlock,closeAudio} from './audio-render.js?v=0.5.2';
import {LocalMp4Audio,hasNativeAac} from './audio-pcm.js?v=0.5.2';
import {clipGainAt} from './transitions.js?v=0.5.2';
import {ensureFonts} from './typography.js?v=0.5.2';
import {Input,ALL_FORMATS,BlobSource,CanvasSink,AudioBufferSink,Output,BufferTarget,Mp4OutputFormat,WebMOutputFormat,CanvasSource,AudioBufferSource,Quality,canEncodeVideo,canEncodeAudio} from './vendor/mediabunny.mjs';
import {duration,projectSize,activeClips,renderFrame,clamp} from './model.js?v=0.5.2';

// Independent bounded producers let the muxer apply backpressure without a cross-track deadlock.
export async function exportProject(project,assets,options,onProgress,externalSignal){
 const controller=new AbortController(),signal=controller.signal,onExternalAbort=()=>controller.abort();
 if(externalSignal.aborted)controller.abort();
 await ensureFonts();
 const total=duration(project),fps=options.fps;const size=projectSize(project.ratio,options.height);
 if(!total)throw Error('Adicione pelo menos um clipe à linha do tempo.');
 if(total>300)throw Error('Esta versão exporta até 5 minutos por projeto.');
 if(total*options.bitrate/8>180e6)throw Error('O arquivo estimado ultrapassa 180 MB. Reduza a qualidade ou divida o projeto para poupar memória.');
 const vc=options.format==='mp4'?'avc':'vp9',ac=options.format==='mp4'?'aac':'opus';
 const latencyMode=options.format==='mp4'?'realtime':'quality';
 if(!await canEncodeVideo(vc,{...size,frameRate:fps,quality:new Quality({bitrate:options.bitrate}),latencyMode}))throw Error(`O navegador não oferece o codificador ${vc.toUpperCase()} nesta resolução. Experimente WebM ou uma resolução menor.`);
 const inputs=new Map(),videoCursors=new Map(),audioCursors=new Map(),images=new Map();let localAudio=null,encodedFrames=0,encodedAudio=0,output,stage='Preparando mídia',currentProgress=0;
 const check=()=>{if(signal.aborted)throw new DOMException('Exportação cancelada','AbortError');};
 const wait=async(p,label,timeout=30000)=>{stage=label;onProgress(currentProgress,label);check();let timer,abort;try{return await Promise.race([p,new Promise((_,reject)=>{abort=()=>reject(new DOMException('Exportação cancelada','AbortError'));signal.addEventListener('abort',abort,{once:true});timer=setTimeout(()=>reject(Error(`A exportação não avançou em ${timeout/1000} segundos (${label}). Tente uma resolução menor.`)),timeout);})]);}finally{clearTimeout(timer);signal.removeEventListener('abort',abort);}};
 const abortOutput=()=>{localAudio?.close(new DOMException('Exportação cancelada','AbortError'));for(const input of inputs.values())input.dispose();if(output&&['pending','started'].includes(output.state))void output.cancel().catch(()=>{});};
 externalSignal.addEventListener('abort',onExternalAbort,{once:true});signal.addEventListener('abort',abortOutput,{once:true});
 const enabled=project.clips.filter(c=>project.tracks.find(t=>t.id===c.track)?.enabled);
 try{
  const used=new Set(enabled.filter(c=>c.assetId).map(c=>c.assetId));
  for(const id of used){check();const asset=assets.get(id);if(!asset?.blob)throw Error('Uma mídia está desconectada. Importe novamente os arquivos originais antes de exportar.');
   if(asset.type==='image'){const bitmap=await createImageBitmap(asset.blob);images.set(id,bitmap);continue;}
  }
  let hasAudio=false;
  for(const c of enabled){check();let input;if(['video','audio'].includes(c.type)){const asset=assets.get(c.assetId);input=new Input({formats:ALL_FORMATS,source:new BlobSource(asset.blob)});inputs.set(c.id,input);}if(c.type==='video'){
    const track=await input.getPrimaryVideoTrack();if(!track||!await track.canDecode())throw Error(`Não foi possível decodificar o vídeo “${c.name}” neste navegador.`);
    const sink=new CanvasSink(track,{height:size.height,poolSize:2});
    const firstFrame=Math.max(0,Math.ceil(c.start*fps-1e-6));const lastFrame=Math.ceil((c.start+c.duration)*fps-1e-6);
    function* times(){for(let f=firstFrame;f<lastFrame;f++)yield sourceAt(c,f/fps);}
    videoCursors.set(c.id,sink.canvasesAtTimestamps(times()));
   }
   if(input&&c.volume>0){const track=await input.getPrimaryAudioTrack();if(track){if(!await track.canDecode())throw Error(`O áudio de “${c.name}” não é compatível com este navegador.`);hasAudio=true;const iter=new AudioBufferSink(track).buffers(c.offset,sourceAt(c,c.start+c.duration));audioCursors.set(c.id,{iter,next:await wait(iter.next(),`lendo início do áudio de ${c.name}`)});}}
  }
  const needsLocalAudio=hasAudio&&ac==='aac'&&!await hasNativeAac();
  if(needsLocalAudio){localAudio=new LocalMp4Audio(signal);await wait(localAudio.init(),'carregando módulo local de áudio (primeiro uso)',60000);}
  else if(hasAudio&&!await canEncodeAudio(ac,{numberOfChannels:2,sampleRate:48000,quality:new Quality({bitrate:192000})}))throw Error(`O codificador de áudio ${ac.toUpperCase()} não está disponível neste navegador.`);
  check();const canvas=document.createElement('canvas');Object.assign(canvas,size);const ctx=canvas.getContext('2d');
  const target=new BufferTarget();output=new Output({format:options.format==='mp4'?new Mp4OutputFormat():new WebMOutputFormat(),target});
  
  const video=new CanvasSource(canvas,{codec:vc,quality:new Quality({bitrate:options.bitrate}),hardwareAcceleration:options.format==='mp4'?'prefer-software':'no-preference',latencyMode,keyFrameInterval:2,onEncodedPacket:()=>encodedFrames++});output.addVideoTrack(video,{frameRate:fps});
  const audio=hasAudio&&!needsLocalAudio?new AudioBufferSource({codec:ac,quality:new Quality({bitrate:192000}),onEncodedPacket:()=>encodedAudio++}):null;if(audio)output.addAudioTrack(audio);
  output.setMetadataTags({title:project.name,artist:'WonderlandMaker'});await output.start();
  const frames=Math.ceil(total*fps),exportDuration=frames/fps;
  // Audio and video must advance independently: MP4's muxer can hold an audio
  // packet until video is available. Awaiting the whole audio track first deadlocks.
  const encodeAudio=async()=>{let audioUntil=0;
  while(hasAudio&&audioUntil<exportDuration-1e-6){
    check();
    const end=Math.min(exportDuration,audioUntil+.5);const mixed=await wait(renderAudioBlock(project,audioCursors,audioUntil,end,48000,2,signal),`mixando áudio em ${audioUntil.toFixed(1)} s`);check();await wait(localAudio?localAudio.add(mixed):audio.add(mixed),`codificando áudio em ${audioUntil.toFixed(1)} s`);audioUntil=end;
  }
  audio?.close();
  };
  const encodeVideo=async()=>{
  for(let f=0;f<frames;f++){
   check();const t=f/fps;currentProgress=.98*f/frames;
   const sources=new Map();for(const c of activeClips(project,t)){
    if(c.type==='image')sources.set(c.id,images.get(c.assetId));
    if(c.type==='video'){const result=await wait(videoCursors.get(c.id).next(),`lendo ${c.name} em ${(c.offset+t-c.start).toFixed(2)} s`);if(result.value)sources.set(c.id,result.value.canvas);}
   }
   renderFrame(ctx,project,t,sources);await wait(video.add(t,1/fps),`codificando quadro ${f+1}`);if(f%5===0){onProgress(currentProgress,`Renderizando quadro ${f+1} de ${frames}`);await new Promise(r=>setTimeout(r,0));}
  }
  video.close();
  };
  await Promise.all([encodeAudio(),encodeVideo()]);
  check();onProgress(.99,'Finalizando o arquivo…');currentProgress=.99;await wait(output.finalize(),'finalizando o arquivo');check();if(encodedFrames!==frames)throw Error(`O codificador produziu ${encodedFrames} de ${frames} quadros. Tente WebM ou uma resolução menor.`);if(hasAudio&&!localAudio&&encodedAudio===0)throw Error('O áudio não foi codificado. Tente novamente ou use WebM.');let finalBuffer=target.buffer;if(localAudio){onProgress(.99,'Finalizando áudio e MP4 no dispositivo…');finalBuffer=await wait(localAudio.finish(finalBuffer,exportDuration),'finalizando áudio e MP4',60000);}onProgress(1,'Seu vídeo está pronto.');return new Blob([finalBuffer],{type:options.format==='mp4'?'video/mp4':'video/webm'});
 }catch(error){controller.abort();for(const input of inputs.values())input.dispose();if(output&&['pending','started'].includes(output.state)){const cancel=output.cancel().catch(()=>{});let timer;await Promise.race([cancel,new Promise(resolve=>timer=setTimeout(resolve,1000))]);clearTimeout(timer);}throw error;}
 finally{localAudio?.close();externalSignal.removeEventListener('abort',onExternalAbort);signal.removeEventListener('abort',abortOutput);for(const input of inputs.values())input.dispose();for(const iter of videoCursors.values())void iter.return().catch(()=>{});for(const {iter} of audioCursors.values())void iter.return().catch(()=>{});for(const image of images.values())image.close();}
}
