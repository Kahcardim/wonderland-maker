import {setupClipIndex, setupPreviewFocus, setupEditingPanels} from './editor-navigation.js?v=4';
import {setupWorkspacePanels} from './workspace-panels.js?v=2';
import {LAYOUTS,applyLayout} from './layouts.js?v=0.5.2';
import {setupStudio} from './studio-pro.js?v=0.5.2';
import {sourceAt,speedAt,integratedSpeed,slicedSpeed} from './edit-tools.js?v=0.5.2';
import {audioChain} from './audio-render.js?v=0.5.2';
import {animateClip} from './keyframes.js?v=0.5.2';
import {buildTemplate,TEMPLATES} from './templates.js?v=festas1';
import {Input,ALL_FORMATS,BlobSource,CanvasSink,AudioBufferSink} from './vendor/mediabunny.mjs';
import {TRACKS,uid,clamp,duration,activeClips,blankProject,makeClip,splitClip,projectSize,timecode,renderFrame,opacityAt,validateProject} from './model.js?v=0.5.2';
import {exportProject} from './exporter.js?v=0.5.2';
import {CAPTION_STYLES,makeCaption,estimateWords,trimCaptionWords,captionsOverlap} from './captions.js?v=0.5.2';
import {TRANSITIONS,previousVisual,transitionFor,setTransition,clipGainAt} from './transitions.js?v=0.5.2';
import {enhancePanels} from './panels-v3.js?v=replace-take1';
import {FONT_FAMILIES,ensureFonts} from './typography.js?v=0.5.2';
import {createPanels} from './panels.js?v=mobile-panels1';

const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const paths={hand:'M8 12V5a2 2 0 0 1 4 0v6-7a2 2 0 0 1 4 0v7-5a2 2 0 0 1 4 0v8a7 7 0 0 1-7 7h-1c-2 0-3-1-4-3l-4-5a2 2 0 0 1 3-2l1 1',expand:'M4 9V4h5 M15 4h5v5 M20 15v5h-5 M9 20H4v-5',captions:'M3 5h18v14H3z M6 10h4 M6 14h4 M14 10h4 M14 14h4',transition:'M4 5h7v14H4z M14 5h7v14h-7z M8 12h9 M13 9l4 3-4 3',
 media:'M4 5h16v14H4z M8 5v14 M16 5v14 M4 9h4 M4 15h4 M16 9h4 M16 15h4',
 text:'M5 5h14 M12 5v14 M8 19h8',audio:'M9 18V5l11-2v13 M9 8l11-2 M6 16a3 3 0 1 0 0 6 3 3 0 0 0 0-6 M17 14a3 3 0 1 0 0 6 3 3 0 0 0 0-6',
 settings:'M4 7h16 M4 17h16 M9 4v6 M16 14v6',sliders:'M4 6h16 M4 12h16 M4 18h16 M8 3v6 M16 9v6 M10 15v6',
 help:'M9.5 8a2.5 2.5 0 1 1 4 2c-1.5 1-1.5 2-1.5 3 M12 16v.2 M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0',
 shield:'M12 3l8 3v6c0 5-8 9-8 9s-8-4-8-9V6z M8 12l3 3 5-6',play:'m9 5 11 7-11 7z',pause:'M8 5h2v14H8z M15 5h2v14h-2z',
 start:'M5 5v14 M18 5l-9 7 9 7z',end:'M19 5v14 M6 5l9 7-9 7z',undo:'M4 9h10a6 6 0 0 1 0 12 M4 9l5-5 M4 9l5 5',redo:'M20 9H10a6 6 0 0 0 0 12 M20 9l-5-5 M20 9l-5 5',
 plus:'M12 5v14 M5 12h14',upload:'M12 16V3 M7 8l5-5 5 5 M4 15v6h16v-6',folder:'M3 7V4h6l3 3h9v13H3z',
 save:'M4 3h13l4 4v14H3V3z M7 3v6h10V3 M7 21v-8h10v8',close:'M6 6l12 12 M18 6 6 18',
 split:'m4 4 16 16 M4 20l16-16 M7 7a3 3 0 1 1-6 0 3 3 0 0 1 6 0 M7 17a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
 duplicate:'M8 8h13v13H8z M16 8V3H3v13h5',delete:'M3 6h18 M9 6V3h6v3 M5 6l1 15h12l1-15 M10 10v7 M14 10v7',
 magnet:'M5 4v9a7 7 0 0 0 14 0V4h-5v9a2 2 0 0 1-4 0V4z M5 8h5 M14 8h5',minus:'M5 12h14',search:'M16 16l5 5 M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0',
 image:'M3 3h18v18H3z M3 17l6-7 5 5 3-3 4 5 M17 7h.01',eye:'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12 M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
 hidden:'M3 3l18 18 M10 5h2c6 0 10 7 10 7s-1 2-3 4 M6 6c-2 2-4 6-4 6s4 7 10 7c2 0 4-1 5-2',
 volume:'M3 9h4l5-4v14l-5-4H3z M16 8a6 6 0 0 1 0 8 M19 5a10 10 0 0 1 0 14',mute:'M3 9h4l5-4v14l-5-4H3z M16 9l6 6 M22 9l-6 6',
 cursor:'M5 3l14 10-7 1-3 7z',download:'M12 3v13 M7 11l5 5 5-5 M4 17v4h16v-4',wave:'M3 10v4 M6 6v12 M9 8v8 M12 3v18 M15 7v10 M18 5v14 M21 10v4',check:'M5 12l4 4L20 5',clock:'M12 7v5l4 2 M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0'
};
const icon=(name)=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[name]||paths.media}"/></svg>`;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const bytes=n=>n>1e9?`${(n/1e9).toFixed(1)} GB`:n>1e6?`${(n/1e6).toFixed(1)} MB`:`${Math.round(n/1e3)} KB`;
$$('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon));
for(const [id,name] of Object.entries({undo:'undo',redo:'redo',play:'play','to-start':'start','to-end':'end',split:'split',duplicate:'duplicate',delete:'delete',snap:'magnet','zoom-out':'minus','zoom-in':'plus'}))$('#'+id).innerHTML=icon(name);
$$('.close-dialog').forEach(el=>el.innerHTML=icon('close'));
$('#export-open').insertAdjacentHTML('afterbegin',icon('download'));

let project=blankProject(),assets=new Map(),clipMedia=new Map(),selected=null,time=0,playing=false,tab='media',filter='all',query='',zoom=65,snapping=true,exporting=false,renderQueued=false,history=[],future=[],db,saveTimer,toastTimer,exportURL,abortController,storageOkay=true,booting=true,importing=false;
const canvas=$('#preview'),ctx=canvas.getContext('2d');
let lastTick=0,lastDraw=0,previewEnd=null,selection=new Set(),showSafe=false,compareColor=false,audioContext;const previewAudio=new Map();
function toast(message,error=false){const el=$('#toast');el.textContent=message;el.classList.toggle('error',error);el.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.hidden=true,error?7500:4200);}
function snapshot(){return structuredClone(project);}
function checkpoint(){history.push(snapshot());if(history.length>60)history.shift();future=[];updateButtons();}
function restore(p){pause();project=structuredClone(p);selected=null;selection.clear();time=clamp(time,0,duration(project));clearClipMedia();renderAll();queueSave();}
function undo(){if(!history.length||exporting)return;future.push(snapshot());restore(history.pop());}
function redo(){if(!future.length||exporting)return;history.push(snapshot());restore(future.pop());}
function updateButtons(){$('#edit-take').hidden=!selected;$('#replace-take').hidden=!isVisual(project.clips.find(c=>c.id===selected));$('#replace-take').disabled=importing||exporting;for(const id of ['split','duplicate','delete'])$('#'+id).disabled=!selected||exporting;$('#undo').disabled=!history.length||exporting;$('#redo').disabled=!future.length||exporting;$('#export-open').disabled=importing||exporting||!project.clips.length;}
function clearClipMedia(){for(const chain of previewAudio.values()){chain.source?.disconnect();chain.input.disconnect();chain.gain.disconnect();}previewAudio.clear();for(const media of clipMedia.values()){media.pause();media.removeAttribute('src');media.load();}clipMedia.clear();}
function releaseAssets(){clearClipMedia();for(const a of assets.values()){if(a.url)URL.revokeObjectURL(a.url);if(a.proxyURL)URL.revokeObjectURL(a.proxyURL);}assets.clear();}
async function dbDelete(store,key){return new Promise((resolve,reject)=>{const t=db.transaction(store,'readwrite');t.objectStore(store).delete(key);t.oncomplete=resolve;t.onerror=()=>reject(t.error);});}
async function dbEntries(store){return new Promise((resolve,reject)=>{const tx=db.transaction(store),o=tx.objectStore(store),keys=o.getAllKeys(),values=o.getAll();tx.oncomplete=()=>resolve(keys.result.map((key,i)=>({key,value:values.result[i]})));tx.onerror=()=>reject(tx.error);});}
async function versions(){return (await dbEntries('projects')).filter(x=>String(x.key).startsWith('version:'+project.id+':')).map(x=>({...x.value,key:x.key})).sort((a,b)=>b.updatedAt-a.updatedAt);}
async function saveVersion(force=true,saved={...snapshot(),updatedAt:Date.now()}){const list=(await dbEntries('projects')).filter(x=>String(x.key).startsWith('version:'+saved.id+':')).sort((a,b)=>b.value.updatedAt-a.value.updatedAt);if(!force&&list[0]&&Date.now()-list[0].value.updatedAt<300000)return;await dbPut('projects','version:'+saved.id+':'+saved.updatedAt,saved);for(const x of list.slice(19))await dbDelete('projects',x.key);}
async function openDB(){return new Promise((resolve,reject)=>{const request=indexedDB.open('alice-studio-v1',1);request.onupgradeneeded=()=>{request.result.createObjectStore('projects');request.result.createObjectStore('media');};request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);});}
async function dbGet(store,key){if(!db)return null;return new Promise((resolve,reject)=>{const request=db.transaction(store).objectStore(store).get(key);request.onsuccess=()=>{
 const value=request.result;
 if(store==='media'&&value?.bytes instanceof ArrayBuffer&&!value.blob){
  const {bytes,...metadata}=value;
  resolve({...metadata,blob:new Blob([bytes],{type:metadata.mime})});
 }else resolve(value);
};request.onerror=()=>reject(request.error);});}
async function dbPut(store,key,value){if(!db)throw Error('Armazenamento indisponível');return new Promise((resolve,reject)=>{const tx=db.transaction(store,'readwrite');tx.objectStore(store).put(value,key);tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);});}
function queueSave(){if(booting)return;clearTimeout(saveTimer);$('#save-state').textContent=storageOkay?'Salvando no navegador…':'Baixe o projeto para guardar a edição';saveTimer=setTimeout(saveNow,450);}
async function saveNow(){clearTimeout(saveTimer);try{const saved={...snapshot(),updatedAt:Date.now()};await dbPut('projects','saved:'+project.id,saved);await dbPut('projects','current',saved);await saveVersion(false,saved);$('#save-state').textContent=storageOkay?'Salvo neste navegador':'Edição salva · algumas mídias precisam ser reconectadas';}catch{$('#save-state').textContent='Sem salvamento local · baixe o projeto';storageOkay=false;}}
async function storeAsset(a){
 const {id,name,type,size,mime,duration,blob}=a;
 const metadata={name,type,size,mime,duration};
 try{
  try{await dbPut('media',id,{...metadata,blob});}
  catch(error){
   if(!db||error?.name==='QuotaExceededError'||!(blob instanceof File))throw error;
   // Some IndexedDB implementations reject the handle of a picker-provided File.
   const bytes=await blob.arrayBuffer();
   await dbPut('media',id,{...metadata,bytes});
  }
 }catch{
  storageOkay=false;
  toast('Não foi possível guardar a mídia neste navegador. Baixe o projeto e mantenha os arquivos originais.',true);
 }
}
function metadata(a){const {id,name,type,duration,size,mime,demoPath}=a;return {id,name,type,duration,size,mime,demoPath};}
async function readPeaks(blob,length){
 if(length>60)return null;
 const input=new Input({formats:ALL_FORMATS,source:new BlobSource(blob)});
 try{const track=await input.getPrimaryAudioTrack();if(!track||!await track.canDecode())return null;const peaks=new Array(150).fill(0);
 for await(const sample of new AudioBufferSink(track).buffers(0,length)){
  const data=sample.buffer.getChannelData(0);for(let i=0;i<data.length;i+=32){const time=sample.timestamp+i/sample.buffer.sampleRate;const bin=Math.min(149,Math.floor(time/length*150));peaks[bin]=Math.max(peaks[bin],Math.abs(data[i]));}
 }
 const max=Math.max(...peaks,.001);return peaks.map(v=>v/max);
 }catch{return null;}finally{input.dispose();}
}
async function hydrate(meta,blob){const url=URL.createObjectURL(blob);const a={...meta,blob,url};const proxy=await dbGet('media','proxy:'+meta.id);if(proxy?.blob)a.proxyURL=URL.createObjectURL(proxy.blob);assets.set(a.id,a);if(a.type==='image'){const image=new Image();image.src=url;await image.decode();a.image=image;a.thumb=url;}else if(a.type==='video'){const input=new Input({formats:ALL_FORMATS,source:new BlobSource(blob)});try{const video=await input.getPrimaryVideoTrack();if(video&&await video.canDecode()){const result=await new CanvasSink(video,{width:240}).getCanvas(.05);if(result)a.thumb=result.canvas.toDataURL('image/jpeg',.7);}}catch{}finally{input.dispose();}}if(a.type==='audio')a.peaks=await readPeaks(blob,a.duration);return a;}
const isVisual = clip => clip?.type === 'image' || clip?.type === 'video';
function fileMediaType(file) {
 if (file.type.startsWith('image/')) return 'image';
 if (file.type.startsWith('audio/') || /\.(mp3|wav|m4a|aac|ogg|flac)$/i.test(file.name)) return 'audio';
 return 'video';
}
async function inspectMedia(file, type) {
 if (file.size > 2e9) throw Error('Use um arquivo de até 2 GB.');
 if (type === 'image') return 5;
 const input = new Input({formats:ALL_FORMATS, source:new BlobSource(file)});
 try {
  const track = type === 'video' ? await input.getPrimaryVideoTrack() : await input.getPrimaryAudioTrack();
  if (!track || !await track.canDecode()) throw Error('Formato ou codec incompatível com este navegador.');
  const length = await input.computeDuration();
  if (!Number.isFinite(length) || length <= 0) throw Error('Duração inválida.');
  return length;
 } finally { input.dispose(); }
}

function replacementTiming(clip, asset) {
 if (asset.type !== 'video' || asset.duration >= clip.duration * integratedSpeed(clip)) return {};
 const speed = asset.duration / clip.duration;
 if (speed < .25) throw Error('O vídeo é curto demais para este take. Escolha outro vídeo ou reduza a duração do take.');
 return { speed: Math.min(speed, 4), speedCurve: undefined };
}

function replaceVisual(clip, asset) {
 if (!isVisual(clip) || !isVisual(asset) || clip.assetId === asset.id) return;
 const timing = replacementTiming(clip, asset);
 checkpoint();
 if (!project.assets.some(meta => meta.id === asset.id)) project.assets.push(metadata(asset));
 Object.assign(clip, timing, { assetId: asset.id, type: asset.type, name: asset.name, offset: 0 });
 project.demo = false;
 const at = time >= clip.start && time < clip.start + clip.duration ? time : clip.start;
 pause();
 clearClipMedia();
 seek(at);
 renderAll();
 queueSave();
 dismissEditingPanel();
 toast(timing.speed ? 'Mídia trocada. A velocidade foi ajustada à duração do take.' : 'Mídia trocada. A duração do take foi preservada.');
}

const replacementInput = $('#replace-file-input');
let pendingReplacement;
function chooseReplacement(clip) {
 pendingReplacement = { project, clip, original: clip.assetId };
 replacementInput.click();
}
replacementInput.onchange = async () => {
 const target = pendingReplacement;
 pendingReplacement = undefined;
 const file = replacementInput.files[0];
 replacementInput.value = '';
 if (!file || !target || importing || exporting) return;
 if (project.assets.length >= 200) { toast('Limite de 200 mídias por projeto.', true); return; }
 const type = fileMediaType(file);
 if (type === 'audio') { toast('Escolha uma foto ou um vídeo.', true); return; }
 importing = true;
 updateButtons();
 let unattached;
 try {
  const length = await inspectMedia(file, type);
  replacementTiming(target.clip, { type, duration: length });
  unattached = uid();
  const asset = await hydrate({id:unattached,name:file.name,type,duration:length,size:file.size,mime:file.type}, file);
  if (project !== target.project || !project.clips.includes(target.clip) || target.clip.assetId !== target.original || selected !== target.clip.id) {
   throw Error('O take mudou durante a importação. Selecione-o e tente novamente.');
  }
  replaceVisual(target.clip, asset);
  unattached = undefined;
  await storeAsset(asset);
  queueSave();
 } catch (error) {
  const asset = assets.get(unattached);
  if (asset?.url) URL.revokeObjectURL(asset.url);
  if (unattached) assets.delete(unattached);
  toast(error.message, true);
 } finally {
  importing = false;
  updateButtons();
 }
};
async function importFiles(files){if(exporting||importing)return;pause();importing=true;updateButtons();let added=0,relinked=0,undoSaved=false;try{for(const file of files){if(file.size>2e9){toast(`“${file.name}” ultrapassa 2 GB. Use uma versão menor nesta primeira versão.`,true);continue;}const missing=project.assets.find(a=>!assets.has(a.id)&&a.name===file.name&&a.size===file.size);if(missing){try{const a=await hydrate(missing,file);await storeAsset(a);relinked++;}catch{toast(`Não foi possível reconectar “${file.name}”.`,true);}continue;}
  if(project.assets.length>=200){toast('Limite de 200 mídias por projeto nesta versão.',true);break;}
  $('#preview-status').textContent=`Importando ${file.name}…`;
  const type=fileMediaType(file);
  try{const length=await inspectMedia(file,type);
   if(!undoSaved){checkpoint();undoSaved=true;}const a=await hydrate({id:uid(),name:file.name,type,duration:length,size:file.size,mime:file.type},file);project.assets.push(metadata(a));await storeAsset(a);added++;
  }catch(e){toast(`${file.name}: ${e.message}`,true);}
 }}finally{importing=false;$('#media-input').value='';renderAll();queueSave();if(added||relinked)toast(`${added?`${added} mídia(s) importada(s)`:''}${added&&relinked?' · ':''}${relinked?`${relinked} reconectada(s)`:''}.`);}}
function addAsset(id,track,start=time){if(project.clips.length>=500){toast('Limite de 500 clipes por projeto.',true);return;}const a=assets.get(id);if(!a){$('#media-input').click();toast('Selecione o arquivo original para reconectar esta mídia.');return;}checkpoint();const target=track||(a.type==='audio'?'a1':'v1');const c=makeClip(a,target,Math.round(start*30)/30);project.clips.push(c);project.demo=false;selected=c.id;renderAll();queueSave();dismissEditingPanel();}
function addText(kind){if(project.clips.length>=500){toast('Limite de 500 clipes por projeto.',true);return;}checkpoint();const presets={title:{text:'Seu próximo\ngrande filme.',fontSize:11,weight:700,y:50},subtitle:{text:'Cada detalhe conta uma história.',fontSize:5,weight:500,y:80},label:{text:'UM NOVO CAPÍTULO',fontSize:3,weight:700,y:25}};const c={...makeClip({id:null,name:'Título',type:'text'},'t1',time),duration:5,...presets[kind],color:'#ffffff',align:'center',fontFamily:'Arial',animation:'fade-up'};c.name=c.text.replace(/\n/g,' ');project.clips.push(c);project.demo=false;selected=c.id;renderAll();queueSave();dismissEditingPanel();}
function removeSelected(){if(!selected)return;checkpoint();const ids=selection.size?selection:new Set([selected]);project.clips=project.clips.filter(c=>!ids.has(c.id));selection.clear();selected=null;selection.clear();time=clamp(time,0,duration(project));renderAll();queueSave();}
function duplicateSelected(){if(project.clips.length>=500){toast('Limite de 500 clipes por projeto.',true);return;}const c=project.clips.find(c=>c.id===selected);if(!c)return;checkpoint();const copy={...structuredClone(c),id:uid(),start:c.start+c.duration};delete copy.transition;if(c.type==='caption'){for(const cue of project.clips.filter(x=>x.type==='caption').sort((a,b)=>a.start-b.start))if(copy.start<cue.start+cue.duration&&copy.start+copy.duration>cue.start)copy.start=cue.start+cue.duration;}project.clips.push(copy);selected=copy.id;selection=new Set([selected]);renderAll();queueSave();}
function splitSelected(){if(project.clips.length>=500){toast('Limite de 500 clipes por projeto.',true);return;}const c=project.clips.find(c=>c.id===selected);if(!c)return;const parts=splitClip(c,time);if(!parts){toast('Posicione o cursor dentro do clipe para dividir.');return;}checkpoint();project.clips.splice(project.clips.indexOf(c),1,...parts);selected=parts[1].id;selection=new Set([selected]);renderAll();queueSave();}
function select(id,additive=false){if(exporting)return;if(!additive)selection.clear();const c=project.clips.find(c=>c.id===id);if(c){const ids=c.groupId?project.clips.filter(x=>x.groupId===c.groupId).map(x=>x.id):[id];const remove=additive&&selection.has(id);for(const cid of ids)remove?selection.delete(cid):selection.add(cid);}else selection.clear();if(selected!==id)$('.inspector').scrollTop=0;selected=selection.has(id)?id:[...selection].at(-1)||null;$('#timeline-choice').value=selected??'';$$('.clip').forEach(el=>{
 const active=selection.has(el.dataset.clip);
 el.classList.toggle('selected',active);
 el.setAttribute('aria-pressed',String(active));
});renderInspector();updateButtons();if(['captions','transitions'].includes(tab))renderLibrary();}

function renderLibrary(){
 $('#library-title').textContent={templates:'Modelos editáveis',layouts:'Layouts de composição',media:'Sua biblioteca',audio:'Biblioteca de áudio',text:'Dê voz às suas ideias',project:'Seu projeto',captions:'Studio de legendas',transitions:'Transições'}[tab];$('#asset-count').textContent=tab==='audio'?project.assets.filter(a=>a.type==='audio').length:project.assets.length;$('#asset-count').hidden=['text','project','captions','transitions','templates','layouts'].includes(tab);
 const el=$('#library-content');
 if(tab==='templates'){el.innerHTML=`<p class="panel-description">Modelos completos para começar.<br>A edição atual fica salva nos seus projetos.</p><div class="editor-template-grid">${TEMPLATES.map(m=>`<article class="editor-template-card"><a href="./editor.html?template=${m.id}"><img src="${m.cover}" alt=""><span>${esc(m.name)}</span><small>${m.ratio} · ${m.length} s · ${esc(m.category)}</small></a><a class="button primary compact full" href="./editor.html?template=${m.id}">Usar este modelo</a></article>`).join('')}</div><a class="button subtle full" href="./">Abrir galeria e prévias</a>`;el.querySelectorAll('a').forEach(a=>a.onclick=async e=>{e.preventDefault();await saveNow();location.assign(a.href);});return;}
 if(tab==='layouts'){el.innerHTML=`<p class="panel-description">Composição pronta para as suas cenas.<br>Selecione uma cena e aplique.</p><div class="layout-gallery">${LAYOUTS.map(m=>`<button class="layout-card" data-layout="${m.id}"><span class="layout-mini ${m.shape}"><i></i><b></b><em></em></span><strong>${m.name}</strong><small>${m.description}</small></button>`).join('')}</div><p class="hint">Altera a composição da cena e adiciona textos editáveis. Os layouts com duas cenas precisam de duas mídias diferentes. Use desfazer para recuperar a composição anterior.</p>`;el.querySelectorAll('[data-layout]').forEach(b=>b.onclick=()=>{try{const next=structuredClone(project),result=applyLayout(next,b.dataset.layout,selected,time);checkpoint();project=next;clearClipMedia();seek(result.start+.1);renderAll();queueSave();dismissEditingPanel();toast('Layout aplicado. Edite os textos e o enquadramento.');}catch(e){toast(e.message,true);}});return;}
 if(refinements.renderLibrary(tab,el))return;
 if(tab==='text'){el.innerHTML=`<p class="panel-description">Uma frase pode mudar tudo. Adicione um texto e ajuste do seu jeito.</p><button class="text-preset" data-text="title"><strong>Adicionar título</strong><small>O começo de uma grande história.</small></button><button class="text-preset subtitle" data-text="subtitle"><strong>Adicionar subtítulo</strong><small>Os detalhes também merecem espaço.</small></button><button class="text-preset label" data-text="label"><strong>ADICIONAR ETIQUETA</strong><small>Um toque editorial.</small></button><p class="hint">Depois de adicionar, selecione o clipe na linha do tempo para editar o conteúdo.</p>`;return;}
 if(tab==='project'){el.innerHTML=`<p class="panel-description">Do cinema ao feed.<br>Escolha a tela da sua história.</p><h3 class="settings-title">Formato do projeto</h3>${formatOptions()}<label class="field">Cor do fundo<input type="color" id="project-bg" value="${project.background}"></label><h3 class="settings-title">Seus arquivos</h3><p class="hint">${project.assets.length} mídias · ${bytes([...assets.values()].reduce((n,a)=>n+(a.size||0),0))}<br>Processamento no seu computador.</p><button id="library-project-save" class="button subtle" style="width:100%">${icon('save')} Baixar projeto</button>`;bindFormat(el);$('#project-bg').onchange=e=>{checkpoint();project.background=e.target.value;draw();queueSave();};$('#library-project-save').onclick=downloadProject;return;}
 const missing=project.assets.filter(a=>!assets.has(a.id));
 const list=project.assets.filter(a=>(tab!=='audio'||a.type==='audio')&&(filter==='all'||a.type===filter)&&a.name.toLowerCase().includes(query.toLowerCase()));
 el.innerHTML=`<button id="import" class="button primary import-button">${icon('plus')} Importar arquivos</button>${missing.length?`<div class="missing-banner">${missing.length} mídia(s) desconectada(s). Importe os arquivos originais para continuar.</div>`:''}<div class="search-box">${icon('search')}<input id="search" aria-label="Buscar mídia" placeholder="Buscar na biblioteca" value="${esc(query)}"></div>${tab==='media'?`<div class="library-filter">${[['all','Tudo'],['video','Vídeos'],['image','Fotos'],['audio','Áudio']].map(([id,label])=>`<button data-filter="${id}" class="${filter===id?'selected':''}">${label}</button>`).join('')}</div>`:''}<div class="asset-grid">${list.map(m=>{const a=assets.get(m.id);return `<article class="asset ${!a?'missing':''}" draggable="${!!a}" data-asset="${esc(m.id)}" title="${esc(m.name)}"><div class="asset-thumb ${m.type==='audio'?'audio-thumb':''}">${a?.thumb?`<img src="${esc(a.thumb)}" alt="">`:icon(a?m.type==='audio'?'wave':'media':'folder')}<span class="asset-type">${m.type==='image'?'FOTO':timecode(m.duration).slice(0,5)}</span><button class="asset-add" data-add="${esc(m.id)}" aria-label="Adicionar ${esc(m.name)}">${icon('plus')}</button></div><div class="asset-name">${esc(m.name)}</div><div class="asset-meta">${m.type==='video'?'Vídeo':m.type==='audio'?'Áudio':'Imagem'} · ${bytes(m.size)}</div></article>`;}).join('')}</div>${!list.length?`<div class="library-empty">${icon(tab==='audio'?'audio':'folder')}<p>${query?'Nenhuma mídia encontrada.':tab==='audio'?'A trilha certa muda tudo.<br>Importe seu áudio para começar.':'Seu espaço está pronto.<br>Importe suas primeiras mídias.'}</p></div>`:''}`;
 $('#import').onclick=()=>$('#media-input').click();$('#search').oninput=e=>{query=e.target.value;const start=e.target.selectionStart;renderLibrary();$('#search').focus();$('#search').setSelectionRange(start,start);};
 $$('.asset').forEach(card=>{card.ondragstart=e=>{e.dataTransfer.setData('application/alice-asset',card.dataset.asset);e.dataTransfer.effectAllowed='copy';};card.ondblclick=()=>addAsset(card.dataset.asset);});
}
function formatOptions(){return `<div class="format-options">${[['16:9','landscape','Paisagem'],['9:16','portrait','Vertical'],['1:1','square','Quadrado']].map(([r,shape,label])=>`<button data-ratio="${r}" class="format-option ${project.ratio===r?'active':''}"><span class="format-shape ${shape}"></span>${r}<span>${label}</span></button>`).join('')}</div>`;}
function bindFormat(root){root.querySelectorAll('[data-ratio]').forEach(b=>b.onclick=()=>{checkpoint();project.ratio=b.dataset.ratio;resizePreview();renderAll();queueSave();dismissEditingPanel();});}
const numeric=(name,label,value,min,max,step=1)=>`<label class="field">${label}<input data-prop="${name}" type="number" value="${value}" min="${min}" max="${max}" step="${step}"></label>`;
const range=(name,label,value,min,max,step=1)=>`<label class="field">${label}<div class="field-range"><input data-prop="${name}" type="range" min="${min}" max="${max}" step="${step}" value="${value}"><input data-prop="${name}" aria-label="${label}" type="number" min="${min}" max="${max}" step="${step}" value="${value}"></div></label>`;
function renderInspector(){const el=$('#inspector-content'),c=project.clips.find(c=>c.id===selected);if(refinements.renderInspector(c,el)){renderTrackPicker(c,el);return;}if(!c){el.innerHTML=`<div class="inspector-empty">${icon('cursor')}<p>Os detalhes fazem a diferença.<br>Selecione um clipe para ajustar.</p></div><div class="inspector-section"><h3 class="section-heading">Formato do projeto</h3>${formatOptions()}</div><div class="inspector-section"><h3 class="section-heading">Um espaço só seu ${icon('shield')}</h3><p class="hint">Edição e exportação acontecem aqui, no seu computador.</p><p class="hint">Prévia leve em ${$('#preview-quality').value}p. Exporte em outra resolução quando estiver pronto.</p></div>`;bindFormat(el);return;}
 const a=assets.get(c.assetId),source=project.assets.find(a=>a.id===c.assetId);const maxDuration=source&&c.type!=='image'?(source.duration-c.offset)/integratedSpeed(c):86400;
 el.innerHTML=`<div class="selected-media"><span class="selected-icon">${icon(c.type==='caption'?'captions':c.type==='text'?'text':c.type==='audio'?'audio':c.type==='image'?'image':'media')}</span><div><strong>${esc(c.name)}</strong><small>${c.type==='text'?'CAMADA DE TEXTO':c.type==='audio'?'CAMADA DE ÁUDIO':'CAMADA VISUAL'}</small></div></div>${c.type==='text'?`<div class="inspector-section"><h3 class="section-heading">Texto</h3><label class="field">Conteúdo<textarea data-prop="text" maxlength="2000">${esc(c.text)}</textarea></label><div class="field-row">${numeric('fontSize','Tamanho (%)',c.fontSize,1,60,.5)}<label class="field">Cor<input data-prop="color" type="color" value="${c.color}"></label></div><label class="field">Peso<select data-prop="weight"><option value="400" ${c.weight===400?'selected':''}>Normal</option><option value="500" ${c.weight===500?'selected':''}>Médio</option><option value="700" ${c.weight===700?'selected':''}>Negrito</option><option value="900" ${c.weight===900?'selected':''}>Extra negrito</option></select></label></div>`:''}<div class="inspector-section"><h3 class="section-heading">Tempo ${icon('clock')}</h3><div class="field-row">${numeric('start','Início (s)',+c.start.toFixed(2),0,86400,.1)}${numeric('duration','Duração (s)',+c.duration.toFixed(2),.05,+maxDuration.toFixed(2),.1)}</div>${['video','audio'].includes(c.type)?numeric('offset','Entrada na mídia (s)',+c.offset.toFixed(2),0,Math.max(0,(source?.duration||c.duration)-c.duration*integratedSpeed(c)),.1):''}</div>${c.type!=='audio'?`<div class="inspector-section"><h3 class="section-heading">Transformação ${icon('sliders')}</h3><div class="field-row">${numeric('x','Posição X (%)',c.x,-100,200)}${numeric('y','Posição Y (%)',c.y,-100,200)}</div>${range('scale','Escala (%)',c.scale,1,300)}${range('rotation','Rotação (°)',c.rotation,-180,180)}${range('opacity','Opacidade (%)',c.opacity,0,100)}${c.type!=='text'?`<label class="field">Enquadramento<select data-prop="fit"><option value="contain" ${c.fit==='contain'?'selected':''}>Conter · preservar imagem</option><option value="cover" ${c.fit==='cover'?'selected':''}>Preencher · cortar bordas</option></select></label>`:''}</div>`:''}${['audio','video'].includes(c.type)?`<div class="inspector-section"><h3 class="section-heading">Áudio ${icon('volume')}</h3>${range('volume','Volume (%)',c.volume,0,100)}</div>`:''}<div class="inspector-section"><h3 class="section-heading">Entradas e saídas</h3><div class="field-row">${numeric('fadeIn','Entrada suave (s)',c.fadeIn,0,Math.min(10,c.duration/2),.1)}${numeric('fadeOut','Saída suave (s)',c.fadeOut,0,Math.min(10,c.duration/2),.1)}</div></div>${['image','video'].includes(c.type)?`<div class="inspector-section"><h3 class="section-heading">Ajustes de imagem</h3>${range('brightness','Brilho (%)',c.brightness,0,200)}${range('contrast','Contraste (%)',c.contrast,0,200)}${range('saturation','Saturação (%)',c.saturation,0,200)}</div>`:''}`;
 refinements.extendInspector(c,el);renderTrackPicker(c,el);
 if(c.type==='text'){const typography=document.createElement('div');typography.className='inspector-section';typography.innerHTML=`<h3 class="section-heading">Tipografia e animação</h3><label class="field">Fonte<select data-prop="fontFamily">${FONT_FAMILIES.map(f=>`<option value="${f}" ${c.fontFamily===f?'selected':''}>${f}</option>`).join('')}</select></label><label class="field">Animação de entrada<select data-prop="animation">${[['none','Sem animação'],['fade-up','Subida suave'],['pop','Pop'],['typewriter','Máquina de escrever']].map(([v,n])=>`<option value="${v}" ${(c.animation||'none')===v?'selected':''}>${n}</option>`).join('')}</select></label>`;el.querySelector('.selected-media').after(typography);}
 let editing=false;el.querySelectorAll('[data-prop]').forEach(input=>{input.onfocus=()=>editing=false;input.oninput=()=>{if(!editing){checkpoint();editing=true;}const prop=input.dataset.prop;let val=['text','color','fit','animation','fontFamily'].includes(prop)?input.value:Number(input.value);if(typeof val==='number'){if(!Number.isFinite(val))return;val=clamp(val,Number(input.min)||0,Number(input.max)||86400);}c[prop]=val;if(prop==='text')c.name=val.replace(/\n/g,' ').slice(0,80)||'Texto';if(prop==='duration'||prop==='offset'){if(source&&c.type!=='image')c.duration=Math.min(c.duration,(source.duration-c.offset)/integratedSpeed(c));c.duration=Math.max(.05,c.duration);}c.fadeIn=Math.min(c.fadeIn,c.duration/2);c.fadeOut=Math.min(c.fadeOut,c.duration/2);el.querySelectorAll(`[data-prop="${prop}"]`).forEach(other=>{if(other!==input)other.value=val;});renderTimeline();draw();syncMedia(true);queueSave();};input.onchange=()=>{editing=false;renderInspector();};});
}
const timelineScroll = $('#timeline-scroll');
const zoomInput = $('#zoom');
const maxZoom = 160;
let zoomFitted = matchMedia('(max-width: 820px)').matches;
let rulerKey = '';

function fitZoom() {
 const length = duration(project) || 12;
 return Math.min(maxZoom, Math.max(1, timelineScroll.clientWidth - 20) / length);
}

function renderRuler() {
 const steps = [.5,1,2,5,10,15,30,60,120,300,600,1800,3600,7200,21600,86400];
 const step = steps.find(amount => amount * zoom >= 68) ?? steps.at(-1);
 const first = Math.max(0, Math.floor(timelineScroll.scrollLeft / zoom / step) - 1);
 const end = Math.ceil((timelineScroll.scrollLeft + timelineScroll.clientWidth) / zoom / step) + 1;
 const key = `${zoom}/${step}/${first}/${end}`;
 if (key === rulerKey) return;
 rulerKey = key;
 const marks = [];
 for (let i = first; i <= end; i++) {
  const seconds = i * step;
  const label = step < 1 ? timecode(seconds) : timecode(seconds).split('.')[0];
  marks.push(`<span class="ruler-mark" style="left:${seconds * zoom}px">${label}</span>`);
 }
 $('#ruler-scale').innerHTML = marks.join('');
}

function renderTimeline(){
 const picker=$('#timeline-choice');
 const clips=[...project.clips].sort((a,b)=>a.start-b.start);
 picker.replaceChildren(new Option('Escolher clipe',''),...clips.map(c=>{
  const track=project.tracks.find(t=>t.id===c.track);
  return new Option(`${c.name} · ${track?.name??''} · ${timecode(c.start)}`,c.id);
 }));
 picker.disabled=clips.length===0;
 picker.value=selected??'';
 const focused=document.activeElement;
 const focusMatch=['clip','toggleTrack','transitionTarget','marker'].find(key=>focused?.dataset[key]!==undefined);
 const total = duration(project);
 if (zoomFitted) zoom = fitZoom();
 const minZoom = Math.min(20, fitZoom());
 zoomInput.value = Math.min(100, Math.max(0, 100 * Math.log(zoom / minZoom) / Math.log(maxZoom / minZoom)));
 zoomInput.setAttribute('aria-valuetext', `${Number(zoom.toPrecision(3))} pixels por segundo`);
 const width = Math.max(timelineScroll.clientWidth, Math.ceil((total || 12) * zoom + 20));
 $('#timeline-surface').style.width = width + 'px';
 renderRuler();
 $('#ruler-markers').innerHTML = (project.markers || []).map(m => `<button class="beat-marker" data-marker="${m.time}" style="left:${m.time * zoom}px" aria-label="${esc(m.label)} em ${m.time.toFixed(2)} segundos" title="${esc(m.label)} · ${m.time.toFixed(2)} s">◆</button>`).join('');
 $('#ruler-markers').querySelectorAll('[data-marker]').forEach(button => button.onclick = () => seek(Number(button.dataset.marker)));
 $('#track-labels').innerHTML=`<div class="track-label-ruler">FAIXAS</div>${project.tracks.map(t=>`<div class="track-label">${icon(t.type==='caption'?'captions':t.type==='text'?'text':t.type==='audio'?'audio':'media')}<span>${esc(t.name)}</span><button class="icon-button" data-toggle-track="${t.id}" aria-label="${t.enabled?'Desativar':'Ativar'} ${esc(t.name)}" title="${t.enabled?'Desativar':'Ativar'} faixa">${icon(t.type==='audio'?(t.enabled?'volume':'mute'):(t.enabled?'eye':'hidden'))}</button></div>`).join('')}`;
 $('#lanes').innerHTML=project.tracks.map(t=>`<div class="lane" data-track="${t.id}">${project.clips.filter(c=>c.track===t.id).map(c=>{const a=assets.get(c.assetId);return `<div class="clip ${c.type} ${selection.has(c.id)||selected===c.id?'selected':''}" data-clip="${esc(c.id)}" style="left:${c.start*zoom}px;width:${Math.max(8,c.duration*zoom)}px;opacity:${t.enabled?1:.35}" tabindex="0" role="button" aria-pressed="${selection.has(c.id)||selected===c.id}" aria-label="${esc(['text','caption'].includes(c.type)?c.text.replace(/\n/g,' '):c.name)}, início ${c.start.toFixed(1)} segundos, duração ${c.duration.toFixed(1)} segundos">${a?.thumb?`<div class="clip-thumb" style="background-image:url('${esc(a.thumb)}')"></div>`:''}${c.type==='audio'?`<svg class="waveform" viewBox="0 0 500 30" preserveAspectRatio="none" aria-hidden="true"><path d="${wavePath(a?.peaks,c,a?.duration)}" fill="none" stroke="#7bc3a8" stroke-width="2"/></svg>`:''}<span class="clip-label">${icon(c.type==='caption'?'captions':c.type==='text'?'text':c.type==='audio'?'audio':c.type==='image'?'image':'media')}${esc(['text','caption'].includes(c.type)?c.text.replace(/\n/g,' '):c.name)}</span><span class="trim-handle left" data-trim="left"></span><span class="trim-handle right" data-trim="right"></span></div>`;}).join('')}${!project.clips.some(c=>c.track===t.id)?`<span class="empty-track">${t.type==='caption'?'Legendas sincronizadas com sua história':t.type==='text'?'Seus títulos aqui':t.type==='audio'?'Arraste sua trilha sonora':'Arraste vídeos ou fotos'}</span>`:''}</div>`).join('');
 for(const c of project.clips){const tr=transitionFor(project,c);if(!tr)continue;const lane=$(`#lanes [data-track="${c.track}"]`),marker=document.createElement('button');marker.className='transition-marker';marker.dataset.transitionTarget=c.id;marker.style.left=c.start*zoom+'px';marker.style.width=Math.max(24,tr.duration*zoom)+'px';marker.title=`${TRANSITIONS.find(t=>t.id===tr.type).name} · ${tr.duration.toFixed(2)} s`;marker.setAttribute('aria-label','Editar transição: '+marker.title);marker.innerHTML=icon('transition');marker.onclick=()=>{tab='transitions';select(c.id);renderAll();};lane?.append(marker);}
 if(focusMatch){
  const attribute=focusMatch.replace(/[A-Z]/g,letter=>'-'+letter.toLowerCase());
  const replacement=$(`[data-${attribute}="${CSS.escape(focused.dataset[focusMatch])}"]`);
  (replacement||$('#timeline-position')).focus({preventScroll:true});
 }
 updateTime();$('#clip-count').textContent=`${project.clips.length} clipe${project.clips.length===1?'':'s'} · ${timecode(total).slice(0,5)}`;
}
// Short audio assets get real amplitude peaks. Long sources show a neutral line.
function wavePath(peaks,c,length){if(!peaks)return 'M0 15H500';return Array.from({length:150},(_,i)=>{const at=sourceAt(c,c.start+i/150*c.duration);const value=peaks[Math.min(149,Math.floor(at/length*150))]||0;const h=Math.max(1,value*13);return `M${i*3.4} ${15-h}v${h*2}`;}).join(' ');}
function updateTime(){const total=duration(project);
 const position=$('#timeline-position');
 position.max=String(total);
 position.disabled=total===0;
 position.value=String(time);
 position.setAttribute('aria-valuetext',`${time.toFixed(2)} de ${total.toFixed(2)} segundos`);$('#current-time').textContent=timecode(time);$('#duration').textContent=timecode(total);$('#playhead').style.left=time*zoom+'px';$('#play').innerHTML=icon(playing?'pause':'play');$('#play').setAttribute('aria-label',playing?'Pausar':'Reproduzir');$('#empty-stage').hidden=project.clips.length>0;$('#demo-tag').hidden=!project.demo;const size=projectSize(project.ratio,1080);$('#project-spec').textContent=`${size.width} × ${size.height} · projeto ${project.ratio}`;}
function renderAll(){selection=new Set([...selection].filter(id=>project.clips.some(c=>c.id===id)));if(selected&&!selection.size)selection.add(selected);
 $('#project-name').value=project.name;updateToolSelection();renderLibrary();renderInspector();renderTimeline();updateButtons();draw();$('#preview-status').textContent=project.demo?'Exemplo editável · experimente':playing?'Reproduzindo':project.clips.length?'Prévia no seu dispositivo':'Pronto para criar';
}
function resizePreview(){Object.assign(canvas,projectSize(project.ratio,Number($('#preview-quality').value)));draw();}
function mediaFor(c){if(clipMedia.has(c.id))return clipMedia.get(c.id);const a=assets.get(c.assetId);if(!a||!['audio','video'].includes(c.type))return null;const media=document.createElement(c.type);media.src=c.type==='video'&&a.proxyURL?a.proxyURL:a.url;media.preload='auto';media.playsInline=true;media.onseeked=()=>{if(!playing&&!exporting)draw();};media.onloadeddata=()=>draw();media.onerror=()=>{if(!media.dataset.errorShown){media.dataset.errorShown='1';toast(`Não foi possível reproduzir “${c.name}”. O navegador pode não suportar o codec.`,true);}};clipMedia.set(c.id,media);try{audioContext??=new AudioContext();const chain=audioChain(audioContext,c),source=audioContext.createMediaElementSource(media);source.connect(chain.input);chain.source=source;previewAudio.set(c.id,chain);}catch{}return media;}
function syncMedia(force=false){
 const current=activeClips(project,time);const activeIDs=new Set(current.map(c=>c.id));for(const [id,m] of clipMedia){if(!activeIDs.has(id)){m.pause();if(!project.clips.some(c=>c.id===id)){m.removeAttribute('src');m.load();clipMedia.delete(id);}}}
 for(const c of current){const m=mediaFor(c);if(!m)continue;const target=sourceAt(c,time);m.playbackRate=speedAt(c,time);m.preservesPitch=false;if(force||Math.abs(m.currentTime-target)>.25){try{m.currentTime=target;}catch{}}
  const gain=clipGainAt(project,c,time),chain=previewAudio.get(c.id);if(chain){m.volume=1;chain.gain.gain.setTargetAtTime(gain,audioContext.currentTime,.01);}else m.volume=Math.min(1,gain);if(playing&&m.paused)m.play().catch(()=>{if(!m.dataset.playFailed){m.dataset.playFailed='1';toast('O navegador bloqueou uma mídia. Pause e tente reproduzir novamente.',true);}});else if(!playing)m.pause();
 }
}
function draw(){if(exporting)return;const sources=new Map();for(const c of activeClips(project,time)){const a=assets.get(c.assetId);if(c.type==='image'&&a?.image)sources.set(c.id,a.image);if(c.type==='video'){const m=mediaFor(c);if(m?.readyState>=2)sources.set(c.id,m);}}
 const view=compareColor?{...project,clips:project.clips.map(c=>({...c,brightness:100,contrast:100,saturation:100,warmth:0,hue:0}))}:project;renderFrame(ctx,view,time,sources);drawGuides();updateTime();
}
function pause(){playing=false;previewEnd=null;for(const m of clipMedia.values())m.pause();updateTime();}
function togglePlay(){if(exporting||!project.clips.length)return;if(playing){pause();return;}if(time>=duration(project)-.03)time=0;playing=true;audioContext?.resume().catch(()=>{});lastTick=performance.now();syncMedia(true);draw();}
function seek(t){if(exporting)return;time=clamp(t,0,duration(project));syncMedia(true);draw();}
function tick(now){if(playing&&!exporting){time+=Math.min((now-lastTick)/1000,.2);lastTick=now;const end=previewEnd??duration(project);if(time>=end){time=end;pause();}syncMedia();if(now-lastDraw>=1000/24){draw();lastDraw=now;}const left=time*zoom;const scroll=$('#timeline-scroll');if(left>scroll.scrollLeft+scroll.clientWidth-35)scroll.scrollLeft=left-scroll.clientWidth/2;}requestAnimationFrame(tick);}
function download(blob,name){const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);}
function downloadProject(){download(new Blob([JSON.stringify(project,null,2)],{type:'application/json'}),`${project.name.replace(/[^\p{L}\p{N} _-]/gu,'').trim()||'Projeto'}.alice`);toast('Edição baixada. Guarde os arquivos de mídia originais junto do projeto.');}
async function openProject(file){if(!file)return;try{if(file.size>5e6)throw Error('Arquivo de projeto maior que o esperado.');const p=validateProject(JSON.parse(await file.text()));checkpoint();pause();project=p;selected=null;selection.clear();time=0;clearClipMedia();for(const meta of p.assets){if(assets.has(meta.id))continue;const cached=await dbGet('media',meta.id);if(cached?.blob)await hydrate(meta,cached.blob);else if(meta.demoPath){const r=await fetch(meta.demoPath);if(r.ok)await hydrate(meta,await r.blob());}}
 resizePreview();renderAll();queueSave();toast('Projeto aberto. Reconecte as mídias indicadas na biblioteca, se necessário.');}catch(e){toast(e.message||'Não foi possível abrir o projeto.',true);}finally{$('#project-input').value='';}}
function newProject(){if(project.clips.length&&!confirm('Começar um novo projeto? Baixe a edição atual antes, se quiser manter uma cópia.'))return;checkpoint();pause();project=blankProject();selected=null;selection.clear();time=0;clearClipMedia();resizePreview();renderAll();queueSave();$('#project-dialog').close();}
async function loadDemo(){if(project.clips.length&&!project.demo&&!confirm('Carregar o exemplo no lugar da edição atual? Baixe o projeto atual para guardar uma cópia.'))return;pause();$('#preview-status').textContent='Preparando exemplo…';try{checkpoint();const p=blankProject();p.name='Um novo olhar';p.demo=true;const specifications=[['demo-film.mp4','Dunas em movimento.mp4','video',6],['demo-poster.jpg','Horizonte dourado.jpg','image',5],['demo-sound.wav','Atmosfera original.wav','audio',12]];for(const [path,name,type,d] of specifications){const response=await fetch('./assets/'+path);if(!response.ok)throw Error('Não foi possível carregar o exemplo.');const blob=await response.blob();const a=await hydrate({id:'alice-'+path,name,type,duration:d,size:blob.size,mime:blob.type,demoPath:'./assets/'+path},blob);p.assets.push(metadata(a));await storeAsset(a);}
 const video=makeClip(assets.get('alice-demo-film.mp4'),'v1',0);video.fadeOut=0;const image=makeClip(assets.get('alice-demo-poster.jpg'),'v1',6);image.duration=6;image.fit='cover';image.fadeIn=0;image.scale=115;image.saturation=55;image.brightness=85;const audio=makeClip(assets.get('alice-demo-sound.wav'),'a1',0);audio.volume=32;audio.fadeIn=1;audio.fadeOut=1.5;
 const title={...makeClip({type:'text',name:'Um novo olhar'},'t1',0),duration:6,text:'UM NOVO\nOLHAR.',fontSize:15,weight:900,color:'#fff8e9',x:50,y:53,align:'center',fadeIn:.5,fadeOut:.4};const title2={...title,id:uid(),name:'Feito por você',start:6,text:'FEITO\nPOR VOCÊ.',fontSize:13};const tag={...title,id:uid(),name:'WonderlandMaker apresenta',duration:5.8,text:'A L I C E   S T U D I O   A P R E S E N T A',fontSize:2.1,weight:500,y:24};title.y=43;title.fontSize=13;title.animation='fade-up';title2.y=43;title2.animation='pop';const cue1=makeCaption('Toda grande história começa com um novo olhar.',.7,4.5,'highlight'),cue2=makeCaption('Agora, crie no seu próprio ritmo.',6.4,4.5,'karaoke');p.clips=[video,image,audio,title,title2,cue1,cue2];setTransition(p,image.id,'dissolve',.8);image.duration+=.8;project=p;selected=null;time=1.2;clearClipMedia();resizePreview();renderAll();syncMedia(true);queueSave();}catch(e){toast(e.message,true);}}

$('#library-content').addEventListener('click',e=>{const add=e.target.closest('[data-add]');if(add){addAsset(add.dataset.add);return;}const preset=e.target.closest('[data-text]');if(preset)addText(preset.dataset.text);const f=e.target.closest('[data-filter]');if(f){filter=f.dataset.filter;renderLibrary();}});
function updateToolSelection(){
 for(const button of $$('[data-tab]')){
  const active=button.dataset.tab===tab;
  button.classList.toggle('active',active);
  button.setAttribute('aria-pressed',String(active));
  button.setAttribute('aria-controls','workspace-library');
 }
}
$$('[data-tab]').forEach(el=>el.onclick=()=>{
 tab=el.dataset.tab;filter='all';query='';$('#library-content').scrollTop=0;
 renderLibrary();updateToolSelection();
});
$('#timeline-choice').onchange=e=>{
 const clip=project.clips.find(c=>c.id===e.target.value);
 pause();select(clip?.id??null);
 if(clip){
  seekAndReveal(clip.start);
  revealTimelineClip(clip.id);
 }else draw();
};
$('#timeline-navigation-toggle').onclick = event => {
 const button = event.currentTarget;
 button.setAttribute('aria-expanded', String(button.getAttribute('aria-expanded') !== 'true'));
};
$('#timeline-position').oninput=e=>{const target=e.target.valueAsNumber;pause();seek(target);};
$('#media-input').onchange=e=>importFiles([...e.target.files]);$('#empty-import').onclick=()=>$('#media-input').click();$('#demo-load').onclick=loadDemo;
$('#project-input').onchange=e=>openProject(e.target.files[0]);$('#project-new').onclick=newProject;$('#project-save').onclick=downloadProject;$('#project-open').onclick=()=>{$('#project-dialog').close();$('#project-input').click();};$('#projects').onclick=()=>$('#project-dialog').showModal();$('#help-open').onclick=()=>$('#help-dialog').showModal();
$$('.close-dialog').forEach(b=>b.onclick=()=>{if(!exporting)b.closest('dialog').close();});$$('dialog').forEach(d=>d.addEventListener('click',e=>{if(!exporting&&e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close();}}));
$('#project-name').onfocus=()=>checkpoint();$('#project-name').oninput=e=>{project.name=e.target.value;queueSave();};$('#project-name').onblur=e=>{if(!project.name.trim()){project.name='Projeto sem título';e.target.value=project.name;queueSave();}};
$('#play').onclick=togglePlay;$('#to-start').onclick=()=>seek(0);$('#to-end').onclick=()=>seek(duration(project));$('#undo').onclick=undo;$('#redo').onclick=redo;$('#split').onclick=splitSelected;$('#duplicate').onclick=duplicateSelected;$('#delete').onclick=removeSelected;$('#preview-quality').onchange=()=>{resizePreview();renderInspector();};
$('#snap').onclick=()=>{snapping=!snapping;$('#snap').classList.toggle('active',snapping);$('#snap').setAttribute('aria-pressed',String(snapping));};
function setZoom(value, fit = false) {
 const wanted = time * zoom - timelineScroll.scrollLeft;
 const anchor = clamp(wanted, 20, timelineScroll.clientWidth - 20);
 zoomFitted = fit;
 zoom = clamp(value, Math.min(20, fitZoom()), maxZoom);
 renderTimeline();
 timelineScroll.scrollLeft = fit ? 0 : time * zoom - anchor;
 renderRuler();
}
zoomInput.oninput = () => {
 const minimum = Math.min(20, fitZoom());
 setZoom(minimum * (maxZoom / minimum) ** (zoomInput.valueAsNumber / 100));
};
$('#zoom-out').onclick = () => setZoom(zoom / 1.35);
$('#zoom-in').onclick = () => setZoom(zoom * 1.35);
$('#zoom-fit').onclick = () => setZoom(fitZoom(), true);

function revealTimelineClip(id) {
 const element = $(`#lanes [data-clip="${CSS.escape(id)}"]`);
 element?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
 return element;
}

function seekAndReveal(target) {
 pause();
 seek(target);
 const x = time * zoom;
 if (x < timelineScroll.scrollLeft || x > timelineScroll.scrollLeft + timelineScroll.clientWidth - 20) {
  timelineScroll.scrollLeft = x - timelineScroll.clientWidth / 2;
 }
}
$('#preview-focus-dialog').addEventListener('keydown', event => {
 if (event.target.closest('input,select,textarea,button') && event.key === ' ') return;
 if (event.key === ' ' && !event.altKey && !event.ctrlKey && !event.metaKey) {
  event.preventDefault();
  togglePlay();
 }
});

function jumpCut(direction) {
 const tracks = new Set(project.tracks.filter(track => track.enabled).map(track => track.id));
 const points = [0, duration(project)];
 for (const clip of project.clips) {
  if (tracks.has(clip.track)) points.push(clip.start, clip.start + clip.duration);
 }
 points.sort((a,b)=>direction * (a-b));
 const next = points.find(point => (point-time) * direction > .001);
 if (next !== undefined) seekAndReveal(next);
}
$('#track-labels').onclick=e=>{const b=e.target.closest('[data-toggle-track]');if(!b)return;checkpoint();const t=project.tracks.find(t=>t.id===b.dataset.toggleTrack);t.enabled=!t.enabled;syncMedia(true);renderAll();queueSave();};
timelineScroll.addEventListener('scroll', () => {
 $('#track-labels').scrollTop = timelineScroll.scrollTop;
 renderRuler();
});
const timelineSurface=$('#timeline-surface');
const touchEdit=$('#touch-edit');
let touchEditing=false;
let lastPointerType='';
touchEdit.onclick=()=>{
 touchEditing=!touchEditing;
 document.body.classList.toggle('touch-editing',touchEditing);
 touchEdit.setAttribute('aria-pressed',String(touchEditing));
};
timelineSurface.addEventListener('click',e=>{
 if(exporting||e.target.closest('[data-transition-target],[data-marker]'))return;
 const clip=e.target.closest('[data-clip]');
 if(clip&&(e.detail===0||(lastPointerType!=='mouse'&&!touchEditing))){
  select(clip.dataset.clip);
  const take = project.clips.find(c => c.id === clip.dataset.clip);
  if (!take) return;
  const tappedTime = e.detail === 0 ? take.start : (e.clientX - timelineSurface.getBoundingClientRect().left) / zoom;
  seekAndReveal(clamp(tappedTime, take.start, take.start + take.duration - .001));
 }else if(!clip&&lastPointerType!=='mouse'){
  pause();seek((e.clientX-timelineSurface.getBoundingClientRect().left)/zoom);
 }
});
$('#lanes').addEventListener('keydown',e=>{
 const clip=e.target.closest('[data-clip]');
 if(!clip||!['Enter',' '].includes(e.key))return;
 e.preventDefault();e.stopPropagation();pause();select(clip.dataset.clip);draw();
});
function trackTimelinePointer(pointerId,onMove,onEnd){
 const move=e=>{if(e.pointerId===pointerId)onMove(e);};
 const end=e=>{
  if(e.pointerId!==pointerId)return;
  document.removeEventListener('pointermove',move);
  document.removeEventListener('pointerup',end);
  document.removeEventListener('pointercancel',end);
  onEnd?.(e);
 };
 document.addEventListener('pointermove',move);
 document.addEventListener('pointerup',end);
 document.addEventListener('pointercancel',end);
}
function snapValue(value,exclude){if(!snapping)return Math.round(value*30)/30;const points=[0,time,...project.clips.filter(c=>c.id!==exclude).flatMap(c=>[c.start,c.start+c.duration])];const closest=points.sort((a,b)=>Math.abs(a-value)-Math.abs(b-value))[0];return Math.abs(closest-value)<8/zoom?closest:Math.round(value*30)/30;}
timelineSurface.addEventListener('pointerdown',e=>{
 lastPointerType=e.pointerType;
 if(exporting||e.button!==0||!e.isPrimary||e.target.closest('[data-transition-target],[data-marker]'))return;
 const clipElement=e.target.closest('[data-clip]');
 const trimEdge = e.target.closest('[data-trim]')?.dataset.trim;
 const directTrim = trimEdge && clipElement?.classList.contains('selected');
 if(e.pointerType!=='mouse'&&(!clipElement||(!touchEditing&&!directTrim)))return;
 if(!clipElement){pause();const r=$('#timeline-surface').getBoundingClientRect();seek((e.clientX-r.left)/zoom);if(!e.target.closest('.ruler'))select(null);const move=ev=>seek((ev.clientX-$('#timeline-surface').getBoundingClientRect().left)/zoom);trackTimelinePointer(e.pointerId,move);return;}
 e.preventDefault();pause();if(e.shiftKey){select(clipElement.dataset.clip,true);return;}if(!selection.has(clipElement.dataset.clip))select(clipElement.dataset.clip);const members=project.clips.filter(c=>selection.has(c.id)).map(c=>({c,start:c.start}));const c=project.clips.find(c=>c.id===selected),before={...c},edge=trimEdge,startX=e.clientX;let changed=false;
 const move=ev=>{if(!changed&&Math.abs(ev.clientX-startX)<3)return;if(!changed){checkpoint();changed=true;}const delta=(ev.clientX-startX)/zoom,asset=project.assets.find(a=>a.id===c.assetId);
  if(edge==='left'){let at=snapValue(before.start+delta,c.id);at=clamp(at,Math.max(0,['video','audio'].includes(c.type)?before.start-before.offset/(before.speed||1):0),before.start+before.duration-.05);c.start=at;c.offset=sourceAt(before,at);c.duration=before.duration+before.start-at;}
  else if(edge==='right'){let end=snapValue(before.start+before.duration+delta,c.id);const max=asset&&['video','audio'].includes(c.type)?before.start+(asset.duration-before.offset)/integratedSpeed(before):86400;c.duration=clamp(end-before.start,.05,max-before.start);}
  else{const change=Math.max(-Math.min(...members.map(m=>m.start)),snapValue(before.start+delta,c.id)-before.start);for(const member of members)member.c.start=member.start+change;c.start=before.start+change;const trackEl=document.elementFromPoint(ev.clientX,ev.clientY)?.closest('[data-track]');if(trackEl&&project.tracks.some(t=>t.id===trackEl.dataset.track&&t.type===({video:'visual',image:'visual',audio:'audio',text:'text',caption:'caption'})[c.type]))c.track=trackEl.dataset.track;}
  if(c.type==='caption'&&edge){if(edge==='left'){const cut=c.start-before.start;if(cut>=0)Object.assign(c,trimCaptionWords(before,cut,before.duration));else c.words=(before.words||estimateWords(before.text,before.duration)).map(w=>({...w,start:w.start-cut,end:w.end-cut}));}else if(c.duration<before.duration)Object.assign(c,trimCaptionWords(before,0,c.duration));else{c.text=before.text;c.name=before.name;c.words=structuredClone(before.words);}c.offset=0;}c.fadeIn=Math.min(c.fadeIn,c.duration/2);c.fadeOut=Math.min(c.fadeOut,c.duration/2);clipElement.style.left=c.start*zoom+'px';clipElement.style.width=Math.max(8,c.duration*zoom)+'px';draw();
 };
 trackTimelinePointer(e.pointerId,move,event=>{
  if(!changed)return;
  if(event.type==='pointercancel'){
   for(const member of members)member.c.start=member.start;
   Object.assign(c,before);
   updateButtons();
  }else if(c.type==='caption'&&captionsOverlap(project.clips.filter(x=>x.type==='caption'&&x.id!==c.id),[c])){
   for(const member of members)member.c.start=member.start;
   Object.assign(c,before);
   toast('A alteração sobrepõe outra legenda e foi revertida.',true);
  }
  renderAll();syncMedia(true);queueSave();
 });
});
$('#lanes').addEventListener('dragover',e=>{if(!e.dataTransfer.types.includes('application/alice-asset'))return;e.preventDefault();const lane=e.target.closest('.lane');if(lane)lane.classList.add('drop-target');});$('#lanes').addEventListener('dragleave',e=>e.target.closest('.lane')?.classList.remove('drop-target'));
$('#lanes').addEventListener('drop',e=>{const id=e.dataTransfer.getData('application/alice-asset');if(!id)return;e.preventDefault();const lane=e.target.closest('.lane');if(!lane)return;lane.classList.remove('drop-target');const a=assets.get(id),track=project.tracks.find(t=>t.id===lane.dataset.track);if(!a||a.type==='audio'&&track.type!=='audio'||a.type!=='audio'&&track.type!=='visual'){toast('Escolha uma faixa compatível com a mídia.');return;}const at=Math.max(0,(e.clientX-$('#timeline-surface').getBoundingClientRect().left)/zoom);addAsset(id,track.id,at);});
let dragDepth=0;document.addEventListener('dragenter',e=>{if(e.dataTransfer?.types.includes('Files')){e.preventDefault();dragDepth++;$('#drop-overlay').hidden=false;}});document.addEventListener('dragleave',e=>{if(e.dataTransfer?.types.includes('Files')){dragDepth--;if(dragDepth<=0)$('#drop-overlay').hidden=true;}});document.addEventListener('dragover',e=>{if(e.dataTransfer?.types.includes('Files'))e.preventDefault();});document.addEventListener('drop',e=>{if(e.dataTransfer?.types.includes('Files')){e.preventDefault();dragDepth=0;$('#drop-overlay').hidden=true;const files=[...e.dataTransfer.files];if(files.length===1&&files[0].name.endsWith('.alice'))openProject(files[0]);else importFiles(files);}});
document.addEventListener('keydown',e=>{if(e.defaultPrevented||exporting||$('dialog[open]')||document.activeElement.closest('input,textarea,select,[contenteditable]')||([' ','Enter'].includes(e.key)&&document.activeElement.closest('button,a,[role=button]')))return;const mod=e.ctrlKey||e.metaKey;if(mod&&e.key.toLowerCase()==='a'){e.preventDefault();selection=new Set(project.clips.map(c=>c.id));selected=project.clips[0]?.id||null;renderAll();}else if(mod&&e.key.toLowerCase()==='z'){e.preventDefault();e.shiftKey?redo():undo();}else if(mod&&e.key.toLowerCase()==='b'){e.preventDefault();splitSelected();}else if(mod&&e.key.toLowerCase()==='d'){e.preventDefault();duplicateSelected();}else if(mod&&e.key.toLowerCase()==='s'){e.preventDefault();downloadProject();}else if(e.code==='Space'){e.preventDefault();togglePlay();}else if(e.key.toLowerCase()==='s')splitSelected();else if(['Delete','Backspace'].includes(e.key)){e.preventDefault();removeSelected();}else if(e.key==='Home'){e.preventDefault();seek(0);}else if(e.key==='End'){e.preventDefault();seek(duration(project));}else if(!mod&&!e.altKey&&['ArrowUp','ArrowDown'].includes(e.key)&&document.activeElement.closest('.timeline')&& !document.activeElement.closest('[role=separator]')){e.preventDefault();jumpCut(e.key==='ArrowUp'?-1:1);}else if(e.key==='ArrowLeft'){e.preventDefault();seekAndReveal(time-(e.shiftKey?1:1/30));}else if(e.key==='ArrowRight'){e.preventDefault();seekAndReveal(time+(e.shiftKey?1:1/30));}});

function exportDetails(){const d=duration(project),size=projectSize(project.ratio,Number($('#export-resolution').value));$('#export-details').textContent=`${size.width} × ${size.height} · ${$('#export-fps').value} fps · ${timecode(d).slice(0,5)}`;$('#export-size').textContent=`≈ ${bytes(d*(Number($('#export-bitrate').value)*1e6+192000)/8)}`;}
$('#export-open').onclick=()=>{pause();exportDetails();$('#export-result').hidden=true;$('#export-progress-wrap').hidden=true;$('#export-dialog').showModal();};$$('#export-dialog select').forEach(el=>el.onchange=exportDetails);$('#export-dialog').addEventListener('cancel',e=>{if(exporting)e.preventDefault();});$('#export-cancel').onclick=()=>{abortController?.abort();$('#export-message').textContent='Cancelando…';};
$('#export-start').onclick=async()=>{
 if(exporting)return;pause();exporting=true;abortController=new AbortController();$('#export-progress-wrap').hidden=false;$('#export-result').hidden=true;$('#export-progress').style.width='0%';$('#export-message').textContent='Verificando mídias e codificadores…';$('#export-cancel').hidden=false;$('#export-start').disabled=true;$$('#export-dialog select').forEach(el=>el.disabled=true);$('.workspace').inert=true;$('.topbar').inert=true;$('#export-dialog .close-dialog').disabled=true;
 try{const blob=await exportProject(snapshot(),assets,{format:$('#export-format').value,height:Number($('#export-resolution').value),fps:Number($('#export-fps').value),bitrate:Number($('#export-bitrate').value)*1e6},(progress,message)=>{$('#export-progress').style.width=`${progress*100}%`;$('#export-message').textContent=`${Math.round(progress*100)}% · ${message}`;},abortController.signal);
  if(exportURL)URL.revokeObjectURL(exportURL);exportURL=URL.createObjectURL(blob);const name=`${project.name.replace(/[^\p{L}\p{N} _-]/gu,'')||'WonderlandMaker'}.${$('#export-format').value}`;const link=document.createElement('a');link.href=exportURL;link.download=name;link.textContent=`Baixar ${name} (${bytes(blob.size)})`;$('#export-result').replaceChildren(link);$('#export-result').hidden=false;link.click();toast('Vídeo exportado. Seu download está pronto.');
 }catch(e){$('#export-message').textContent=e.name==='AbortError'?'Exportação cancelada. Seu projeto continua aqui.':e.message;toast(e.name==='AbortError'?'Exportação cancelada.':e.message,e.name!=='AbortError');}
 finally{exporting=false;abortController=null;$('#export-start').disabled=false;$('#export-cancel').hidden=true;$$('#export-dialog select').forEach(el=>el.disabled=false);$('.workspace').inert=false;$('.topbar').inert=false;$('#export-dialog .close-dialog').disabled=false;draw();updateButtons();}
};
window.addEventListener('resize',()=>{if(!renderQueued){renderQueued=true;requestAnimationFrame(()=>{renderQueued=false;renderTimeline();});}});window.addEventListener('beforeunload',e=>{if(exporting){e.preventDefault();e.returnValue='';}else if(saveTimer)saveNow();});
async function openEntry(){
 const params=new URLSearchParams(location.search),template=params.get('template'),projectId=params.get('project');
 if(!template&&!projectId)return;
 try{
  let next;
  if(template){if(template!=='blank'&&!TEMPLATES.some(m=>m.id===template))throw Error('Modelo não encontrado.');next=buildTemplate(template);if(template==='blank'&&['9:16','16:9','1:1'].includes(params.get('ratio')))next.ratio=params.get('ratio');}
  else{const saved=await dbGet('projects','saved:'+projectId);if(saved){next=validateProject(saved);if(saved.isTemplate){next.id=uid();next.name=saved.name.replace(/^Modelo · /,'');delete next.isTemplate;}}else if(project.id===projectId)return;else throw Error('Esse projeto não está disponível neste navegador.');}
  if(project.clips.length)await dbPut('projects','saved:'+project.id,{...snapshot(),updatedAt:Date.now()});
  for(const meta of next.assets){if(assets.has(meta.id))continue;const cached=await dbGet('media',meta.id);let blob=cached?.blob;if(!blob&&meta.demoPath){const r=await fetch(meta.demoPath);if(!r.ok)throw Error('Não foi possível carregar uma mídia do modelo.');blob=await r.blob();}if(blob){const a=await hydrate(meta,blob);meta.size=blob.size;if(!cached?.blob)await storeAsset(a);}}
  pause();project=next;selected=null;selection.clear();time=0;clearClipMedia();resizePreview();renderAll();toast(template==='blank'?'Projeto em branco criado. A edição anterior permanece em Seus projetos.':template?'Modelo carregado. Importe suas mídias e use Trocar mídia da cena.':'Projeto recuperado.');
  window.history.replaceState(null,'','./editor.html');
 }catch(e){toast(e.message||'Não foi possível abrir esta edição.',true);}
}
async function init(){await ensureFonts();try{db=await openDB();const saved=await dbGet('projects','current');if(saved){project=validateProject(saved);for(const meta of project.assets){const a=await dbGet('media',meta.id);if(a?.blob)try{await hydrate(meta,a.blob);}catch{}}resizePreview();renderAll();}else if(!new URLSearchParams(location.search).has('template'))await loadDemo();await openEntry();}catch{storageOkay=false;toast('O salvamento local está indisponível. Baixe o projeto para guardar sua edição.',true);renderAll();}finally{booting=false;syncMedia(true);queueSave();history=[];future=[];updateButtons();window.dispatchEvent(new Event('alice-ready'));requestAnimationFrame(tick);}}
const panelApi={replaceVisual,chooseReplacement,closePanel:()=>dismissEditingPanel(),assets:()=>[...assets.values()],importMedia:()=>$('#media-input').click(),project:()=>project,selected:()=>selected,time:()=>time,checkpoint,select,seek,notify:toast,icon,download,clearMedia:clearClipMedia,redraw:()=>{renderTimeline();syncMedia(false);draw();updateButtons();queueSave();},refresh:()=>{renderAll();syncMedia(true);queueSave();},preview:(start,length)=>{pause();seek(start);previewEnd=Math.min(duration(project),start+length);playing=true;audioContext?.resume().catch(()=>{});lastTick=performance.now();syncMedia(true);draw();}};
const studio=setupStudio({...panelApi,pause,selection:()=>[...selection],safe(value){if(value!==undefined){showSafe=value;draw();}return showSafe;},compare(value){compareColor=value;draw();},cover:saveCover,get:dbGet,put:dbPut,versions,saveVersion,replace:replaceProject,importBlob,proxy:saveProxy,clearProxies});const proButton=document.createElement('button');proButton.id='studio-tools';proButton.className='button subtle compact';proButton.innerHTML=`<span class="studio-icon">${icon('sliders')}</span>Ferramentas`;proButton.onclick=()=>studio.open();$('#projects').before(proButton);
const refinements=enhancePanels(createPanels(panelApi),panelApi);
setupWorkspacePanels($('.workspace'));
const dismissEditingPanel = setupEditingPanels();
setupPreviewFocus();
setupClipIndex({
 project: () => project,
 selected: () => selected,
 timecode,
 reveal: clip => {
  select(clip.id);
  seekAndReveal(clip.start);
  revealTimelineClip(clip.id)?.focus({ preventScroll: true });
 }
});
for(const dialog of $$('dialog:not([aria-labelledby])')){
 const title=dialog.querySelector('h2');
 if(title){title.id=dialog.id+'-title';dialog.setAttribute('aria-labelledby',title.id);}
}
init();

async function replaceProject(raw){const p=validateProject(raw);await saveNow();checkpoint();pause();for(const meta of p.assets){if(!assets.has(meta.id)){const cached=await dbGet('media',meta.id);if(cached?.blob)await hydrate(meta,cached.blob);}}project=p;selected=null;selection.clear();time=0;clearClipMedia();resizePreview();renderAll();queueSave();}
async function importBlob(meta,blob,add=false,start=time,attach=true){if(attach&&project.assets.length>=200&&!project.assets.some(a=>a.id===meta.id))throw Error('Limite de mídias.');const a=await hydrate({...meta,size:blob.size},blob);await storeAsset(a);if(attach&&!project.assets.some(x=>x.id===a.id))project.assets.push(metadata(a));if(add){if(project.clips.length>=500)throw Error('Limite de clipes.');checkpoint();const c=makeClip(a,a.type==='audio'?'a1':'v1',start);if(a.type==='audio')c.role='voice';project.clips.push(c);selected=c.id;}renderAll();queueSave();return a;}
async function saveProxy(id,blob){await dbPut('media','proxy:'+id,{blob});const a=assets.get(id);if(a.proxyURL)URL.revokeObjectURL(a.proxyURL);a.proxyURL=URL.createObjectURL(blob);clearClipMedia();syncMedia(true);draw();}
async function clearProxies(){for(const meta of project.assets){await dbDelete('media','proxy:'+meta.id);const a=assets.get(meta.id);if(a?.proxyURL){URL.revokeObjectURL(a.proxyURL);delete a.proxyURL;}}clearClipMedia();syncMedia(true);draw();}
function selectionBounds(original){const c=animateClip(original,time),w=canvas.width,h=canvas.height,a=assets.get(c.assetId);let width=w*.65,height=Math.min(w,h)*(c.fontSize||8)/100*(c.text?.split('\n').length||1)*1.3;if(['image','video'].includes(c.type)){const src=c.type==='image'?a?.image:mediaFor(c),sw=src?.naturalWidth||src?.videoWidth||w,sh=src?.naturalHeight||src?.videoHeight||h,fit=c.fit==='cover'?Math.max(w/sw,h/sh):Math.min(w/sw,h/sh);width=sw*fit;height=sh*fit;}width*=c.scale/100;height*=c.scale/100;return {x:c.x/100*w-width/2,y:c.y/100*h-height/2,width,height,c};}
function drawGuides(){const w=canvas.width,h=canvas.height;ctx.save();ctx.filter='none';ctx.globalAlpha=1;ctx.lineWidth=2;if(showSafe){ctx.strokeStyle='#ffffff88';ctx.setLineDash([8,6]);ctx.strokeRect(w*.08,h*.12,w*.84,h*.72);ctx.setLineDash([]);}const c=project.clips.find(c=>c.id===selected&&c.type!=='audio'&&time>=c.start&&time<c.start+c.duration);if(c){const b=selectionBounds(c);ctx.strokeStyle='#d4b3ff';ctx.strokeRect(b.x,b.y,b.width,b.height);ctx.fillStyle='#e5ff70';ctx.fillRect(b.x+b.width-5,b.y+b.height-5,10,10);}ctx.restore();}
let previewPointerType = '';
canvas.addEventListener('click', event => {
 if (exporting || touchEditing || !['touch','pen'].includes(previewPointerType)) return;
 const rect = canvas.getBoundingClientRect();
 const x = (event.clientX - rect.left) * canvas.width / rect.width;
 const y = (event.clientY - rect.top) * canvas.height / rect.height;
 const order = new Map(project.tracks.map((track, index) => [track.id,index]));
 const take = activeClips(project,time).filter(isVisual)
  .sort((a,b) => order.get(a.track)-order.get(b.track) || b.start-a.start)
  .find(clip => {
   if (clip.box) {
    const {x:left,y:top,w,h} = clip.box;
    if (x < left/100*canvas.width || x > (left+w)/100*canvas.width || y < top/100*canvas.height || y > (top+h)/100*canvas.height) return false;
   }
   const bounds = selectionBounds(clip);
   return x >= bounds.x && x <= bounds.x+bounds.width && y >= bounds.y && y <= bounds.y+bounds.height;
  });
 if (!take) return;
 pause();
 select(take.id);
 draw();
});
canvas.addEventListener('pointerdown',e=>{previewPointerType=e.pointerType;if(e.button!==0||!e.isPrimary||exporting||(e.pointerType!=='mouse'&&!touchEditing))return;pause();const rect=canvas.getBoundingClientRect(),point={x:(e.clientX-rect.left)*canvas.width/rect.width,y:(e.clientY-rect.top)*canvas.height/rect.height},active=activeClips(project,time).filter(c=>c.type!=='audio').reverse(),current=active.find(c=>c.id===selected);let chosen=current&&selectionBounds(current);const corner=chosen&&Math.hypot(point.x-chosen.x-chosen.width,point.y-chosen.y-chosen.height)<18;if(!corner){const c=active.find(c=>{const b=selectionBounds(c);return point.x>=b.x&&point.x<=b.x+b.width&&point.y>=b.y&&point.y<=b.y+b.height;});if(!c){select(null);draw();return;}select(c.id,e.shiftKey);if(e.shiftKey){draw();return;}chosen=selectionBounds(c);}const c=project.clips.find(c=>c.id===selected),before=structuredClone(c),cx=point.x,cy=point.y;let changed=false;canvas.setPointerCapture(e.pointerId);const move=ev=>{const x=(ev.clientX-rect.left)*canvas.width/rect.width,y=(ev.clientY-rect.top)*canvas.height/rect.height;if(!changed&&Math.hypot(x-cx,y-cy)<2)return;if(!changed){checkpoint();changed=true;}if(corner){const factor=Math.max(.05,Math.hypot(x-(chosen.x+chosen.width/2),y-(chosen.y+chosen.height/2))/Math.hypot(chosen.width/2,chosen.height/2));c.scale=clamp(before.scale*factor,1,500);if(before.keyframes)c.keyframes=before.keyframes.map(k=>({...k,scale:clamp(k.scale*factor,1,500)}));}else{const dx=(x-cx)/canvas.width*100,dy=(y-cy)/canvas.height*100;c.x=clamp(before.x+dx,-100,200);c.y=clamp(before.y+dy,-100,200);if(before.keyframes)c.keyframes=before.keyframes.map(k=>({...k,x:clamp(k.x+dx,-100,200),y:clamp(k.y+dy,-100,200)}));}draw();};const up=()=>{canvas.removeEventListener('pointermove',move);canvas.removeEventListener('pointerup',up);canvas.removeEventListener('pointercancel',up);if(changed){renderInspector();queueSave();}};canvas.addEventListener('pointermove',move);canvas.addEventListener('pointerup',up,{once:true});canvas.addEventListener('pointercancel',up,{once:true});draw();});
async function saveCover(){const out=document.createElement('canvas');Object.assign(out,projectSize(project.ratio,1080));const sources=new Map(),inputs=[];try{for(const c of activeClips(project,time)){const a=assets.get(c.assetId);if(c.type==='image'&&a?.image)sources.set(c.id,a.image);if(c.type==='video'){if(!a?.blob)throw Error('Reconecte o vídeo para gerar a capa.');const input=new Input({formats:ALL_FORMATS,source:new BlobSource(a.blob)});inputs.push(input);const track=await input.getPrimaryVideoTrack(),frame=await new CanvasSink(track,{height:out.height}).getCanvas(sourceAt(c,time));if(frame)sources.set(c.id,frame.canvas);}}renderFrame(out.getContext('2d'),project,time,sources);const blob=await new Promise(r=>out.toBlob(r));if(!blob)throw Error('Não foi possível gerar a capa.');download(blob,project.name+'_Capa.png');}finally{inputs.forEach(i=>i.dispose());}}
function renderTrackPicker(c,el){if(!c)return;const type=({video:'visual',image:'visual',audio:'audio',text:'text',caption:'caption'})[c.type],tracks=project.tracks.filter(t=>t.type===type);if(tracks.length<2)return;const section=document.createElement('div');section.className='inspector-section';section.innerHTML=`<label class="field">Faixa da camada<select id="clip-track-select">${tracks.map(t=>`<option value="${esc(t.id)}" ${t.id===c.track?'selected':''}>${esc(t.name)}</option>`).join('')}</select></label>`;el.querySelector('.selected-media')?.after(section);section.querySelector('select').onchange=e=>{checkpoint();c.track=e.target.value;renderAll();queueSave();};}
