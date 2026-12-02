import {speedPoints,integratedSpeed,sourceAt,slicedSpeed} from './edit-tools.js?v=0.5.2';
import {normalizeKeyframes,sliceKeyframes} from './keyframes.js?v=0.5.2';
import {renderLayers} from './compositor.js?v=0.5.2';
import {CAPTION_STYLES,estimateWords,sanitizeWords,trimCaptionWords} from './captions.js?v=0.5.2';
import {TRANSITIONS,transitionOptions} from './transitions.js?v=0.5.2';
import {FONT_FAMILIES} from './typography.js?v=0.5.2';
import {normalizeMotion} from './motion.js?v=0.5.2';
export const TRACKS = [
 {id:'c1',type:'caption',name:'Legendas',enabled:true},
 {id:'t1',type:'text',name:'Títulos',enabled:true},
 {id:'v2',type:'visual',name:'Sobreposição',enabled:true},
 {id:'v1',type:'visual',name:'Vídeo principal',enabled:true},
 {id:'a1',type:'audio',name:'Trilha sonora',enabled:true},
];
export const uid = () => crypto.randomUUID();
export const clamp = (n,a,b) => Math.max(a,Math.min(b,n));
export const duration = p => Math.max(0,...p.clips.map(c=>c.start+c.duration));
export const activeClips = (p,t) => p.clips.filter(c=>t>=c.start-1e-7 && t<c.start+c.duration-1e-7 && p.tracks.find(x=>x.id===c.track)?.enabled);
export function blankProject(){return {version:1,id:uid(),name:'Projeto sem título',ratio:'16:9',background:'#101014',demo:false,tracks:structuredClone(TRACKS),clips:[],assets:[]};}
export function makeClip(asset,track,start=0){return {id:uid(),assetId:asset.id,type:asset.type,name:asset.name,track,start,offset:0,duration:asset.type==='image'?5:asset.duration,x:50,y:50,scale:100,rotation:0,opacity:100,volume:100,fit:'contain',fadeIn:0,fadeOut:0,brightness:100,contrast:100,saturation:100};}
export function splitClip(c,t){const at=t-c.start;if(at<.05||at>c.duration-.05)return null;const left={...c,duration:at,fadeOut:0},right={...c,id:uid(),start:t,duration:c.duration-at,offset:sourceAt(c,t),fadeIn:0};delete right.transition;if(['video','audio'].includes(c.type)){Object.assign(left,slicedSpeed(c,c.start,t));Object.assign(right,slicedSpeed(c,t,c.start+c.duration));}if(c.keyframes?.length){left.keyframes=sliceKeyframes(c,0,at/c.duration);right.keyframes=sliceKeyframes(c,at/c.duration,1);}if(c.type==='caption'){Object.assign(left,trimCaptionWords(c,0,at));Object.assign(right,trimCaptionWords(c,at,c.duration));right.offset=0;}return [left,right];}
export function projectSize(ratio,shortEdge){const [w,h]=ratio.split(':').map(Number);return w>=h?{width:Math.round(shortEdge*w/h/2)*2,height:shortEdge}:{width:shortEdge,height:Math.round(shortEdge*h/w/2)*2};}
export const timecode = t => {const cs=Math.floor(Math.max(0,t)*100+1e-6);return `${String(Math.floor(cs/6000)).padStart(2,'0')}:${String(Math.floor(cs/100)%60).padStart(2,'0')}.${String(cs%100).padStart(2,'0')}`;};
export function opacityAt(c,t){return c.opacity/100*Math.min(1,c.fadeIn>0?(t-c.start)/c.fadeIn:1,c.fadeOut>0?(c.start+c.duration-t)/c.fadeOut:1);}
export function renderFrame(ctx,p,t,sources){renderLayers(ctx,p,t,sources);}
export function validateProject(raw){
 if(!raw||raw.version!==1||!Array.isArray(raw.clips)||!Array.isArray(raw.assets)||raw.clips.length>500||raw.assets.length>200)throw Error('Arquivo de projeto inválido.');
 const p=blankProject();p.id=typeof raw.id==='string'?raw.id:uid();p.name=String(raw.name||'Projeto importado').slice(0,80);p.ratio=['16:9','9:16','1:1'].includes(raw.ratio)?raw.ratio:'16:9';p.background=/^#[a-f\d]{6}$/i.test(raw.background)?raw.background:'#101014';p.demo=!!raw.demo;p.isTemplate=raw.isTemplate===true;
 p.tracks=TRACKS.map(t=>({...t,enabled:raw.tracks?.find(x=>x.id===t.id)?.enabled!==false}));const trackIds=new Set(p.tracks.map(t=>t.id));for(const t of (Array.isArray(raw.tracks)?raw.tracks:[]).slice(0,24)){if(!/^[\w-]{1,80}$/.test(t.id)||trackIds.has(t.id)||!['visual','text','caption','audio'].includes(t.type))continue;p.tracks.push({id:t.id,type:t.type,name:String(t.name||'Faixa').slice(0,60),enabled:t.enabled!==false});trackIds.add(t.id);}const order=(Array.isArray(raw.tracks)?raw.tracks:[]).map(t=>t.id);p.tracks.sort((a,b)=>{const ai=order.indexOf(a.id),bi=order.indexOf(b.id);return (ai<0?100:ai)-(bi<0?100:bi);});p.markers=(Array.isArray(raw.markers)?raw.markers:[]).filter(m=>Number.isFinite(+m.time)&&m.time>=0).slice(0,500).map(m=>({time:Math.min(86400,+m.time),label:String(m.label||'Marcador').slice(0,60)}));p.coverTime=Math.max(0,Math.min(86400,+raw.coverTime||0));p.brand=raw.brand&&typeof raw.brand==='object'?{name:String(raw.brand.name||'').slice(0,80),color:/^#[a-f\d]{6}$/i.test(raw.brand.color)?raw.brand.color:'#d4b3ff',fontFamily:FONT_FAMILIES.includes(raw.brand.fontFamily)?raw.brand.fontFamily:'Open Sans',logoId:String(raw.brand.logoId||'').slice(0,80)}:undefined;
 p.assets=raw.assets.map(a=>({id:String(a.id).slice(0,80),name:String(a.name||'Mídia').slice(0,160),type:['video','image','audio'].includes(a.type)?a.type:'image',duration:clamp(Number(a.duration)||5,.05,86400),size:Number(a.size)||0,mime:String(a.mime||''),demoPath:typeof a.demoPath==='string'&&/^\.?\/assets\/demo[\w.-]+$/.test(a.demoPath)?a.demoPath.replace(/^\//,'./'):undefined}));
 const ids=new Set();for(const r of raw.clips){if(!['video','image','audio','text','caption'].includes(r.type))continue;const type=r.type;const asset=p.assets.find(a=>a.id===r.assetId);if(!['text','caption'].includes(type)&&(!asset||asset.type!==type))continue;const trackType=type==='caption'?'caption':type==='text'?'text':type==='audio'?'audio':'visual',track=p.tracks.find(t=>t.id===r.track&&t.type===trackType)?.id||p.tracks.find(t=>t.type===trackType).id;const id=String(r.id||uid());if(ids.has(id))continue;ids.add(id);const num=(key,def,min,max)=>clamp(Number.isFinite(Number(r[key]))?Number(r[key]):def,min,max);
  const offset=num('offset',0,0,asset?.duration||86400);const speed=Number.isFinite(+r.speed)?Math.max(.25,Math.min(4,+r.speed)):1,speedCurve=r.speedCurve?speedPoints(r):undefined;const remaining=asset&&type!=='image'?(asset.duration-offset)/integratedSpeed({speed,speedCurve}):86400;if(remaining<.05)continue;
  const c={id,assetId:asset?.id,type,name:String(r.name||'Clipe').slice(0,160),track,start:num('start',0,0,86400),duration:num('duration',5,.05,Math.min(86400,remaining)),offset,x:num('x',50,-100,200),y:num('y',50,-100,200),scale:num('scale',100,1,500),rotation:num('rotation',0,-360,360),opacity:num('opacity',100,0,100),volume:num('volume',100,0,100),fit:r.fit==='cover'?'cover':'contain',fadeIn:num('fadeIn',0,0,10),fadeOut:num('fadeOut',0,0,10),brightness:num('brightness',100,0,200),contrast:num('contrast',100,0,200),saturation:num('saturation',100,0,200)};
  Object.assign(c,{speed,speedCurve,groupId:typeof r.groupId==='string'?r.groupId.slice(0,80):undefined,gainDb:num('gainDb',0,-24,18),clarity:r.clarity===true,duck:r.duck===true,role:r.role==='voice'?'voice':'music',warmth:num('warmth',0,-40,40),hue:num('hue',0,-180,180)});
  if(['text','caption'].includes(type))Object.assign(c,{text:String(r.text||'Seu texto').slice(0,2000),fontSize:num('fontSize',10,1,60),weight:[400,500,700,900].includes(Number(r.weight))?Number(r.weight):700,color:/^#[a-f\d]{6}$/i.test(r.color)?r.color:'#ffffff',align:['center','left','right'].includes(r.align)?r.align:'center'});
  if(['text','caption'].includes(type))Object.assign(c,{fontFamily:FONT_FAMILIES.includes(r.fontFamily)?r.fontFamily:'Arial',animation:['fade-up','pop','typewriter'].includes(r.animation)?r.animation:'none'});
  if(type==='caption'){const words=sanitizeWords(r.words,c.text,c.duration);Object.assign(c,{captionStyle:CAPTION_STYLES.some(s=>s.id===r.captionStyle)?r.captionStyle:'classic',boxColor:/^#[a-f\d]{6}$/i.test(r.boxColor)?r.boxColor:'#17141f',highlightColor:/^#[a-f\d]{6}$/i.test(r.highlightColor)?r.highlightColor:'#d4b3ff',words:words||estimateWords(c.text,c.duration),wordTiming:words&&['manual','recognized'].includes(r.wordTiming)?r.wordTiming:'estimated'});}
  if(type==='caption')Object.assign(c,{maxWords:Math.round(num('maxWords',6,1,12)),maxLines:Math.round(num('maxLines',2,1,3)),uppercase:r.uppercase===true,outline:num('outline',2,0,15),eyebrow:String(r.eyebrow||'').slice(0,60)});
  if(['video','image'].includes(type)&&r.box)c.box={x:Math.max(0,Math.min(95,+r.box.x||0)),y:Math.max(0,Math.min(95,+r.box.y||0)),w:Math.max(5,Math.min(100,+r.box.w||100)),h:Math.max(5,Math.min(100,+r.box.h||100))};
  if(['video','image'].includes(type)&&r.motion)c.motion=normalizeMotion(r.motion);
  if(['video','image'].includes(type)&&r.transition&&TRANSITIONS.some(t=>t.id===r.transition.type))c.transition={...transitionOptions(r.transition),type:r.transition.type,duration:clamp(Number(r.transition.duration)||.6,.1,3),fromId:String(r.transition.fromId).slice(0,100)};
  if(type!=='audio'&&r.keyframes)c.keyframes=normalizeKeyframes(r.keyframes,c);
  p.clips.push(c);
 }return p;
}
