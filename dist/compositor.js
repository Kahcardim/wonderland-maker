import {colorFilter} from './edit-tools.js?v=0.5.2';
import {animateClip} from './keyframes.js?v=0.5.2';
import {drawCaption} from './captions.js?v=0.5.2';
import {fontStack} from './typography.js?v=0.5.2';
import {motionAt} from './motion.js?v=0.5.2';
import {transitionProgress} from './transitions.js?v=0.5.2';
const clamp=v=>Math.max(0,Math.min(1,v));
const opacity=(c,t)=>c.opacity/100*Math.min(1,c.fadeIn?(t-c.start)/c.fadeIn:1,c.fadeOut?(c.start+c.duration-t)/c.fadeOut:1);
function visual(ctx,c,t,src,w,h,extra={}){
 if(!src)return;c=animateClip(c,t);const sw=src.videoWidth||src.naturalWidth||src.width,sh=src.videoHeight||src.naturalHeight||src.height;if(!sw||!sh)return;
 const motion=motionAt(c,t);ctx.save();ctx.globalAlpha=clamp((extra.transition?c.opacity/100:opacity(c,t))*(extra.alpha??1));
 if(c.box){ctx.beginPath();ctx.rect(c.box.x/100*w,c.box.y/100*h,c.box.w/100*w,c.box.h/100*h);ctx.clip();}
 if(extra.wipe!==undefined){const q=extra.wipe,d=extra.direction;ctx.beginPath();if(d==='up')ctx.rect(0,h*(1-q),w,h*q);else if(d==='down')ctx.rect(0,0,w,h*q);else if(d==='right')ctx.rect(0,0,w*q,h);else ctx.rect(w*(1-q),0,w*q,h);ctx.clip();}
 if(extra.iris!==undefined){const center={left:[w*.15,h*.5],right:[w*.85,h*.5],up:[w*.5,h*.15],down:[w*.5,h*.85]}[extra.direction]||[w/2,h/2];ctx.beginPath();ctx.arc(...center,Math.hypot(w,h)*extra.iris,0,Math.PI*2);ctx.clip();}
 ctx.translate(c.x/100*w+motion.x*w+(extra.x||0),c.y/100*h+motion.y*h+(extra.y||0));ctx.rotate(c.rotation*Math.PI/180+(extra.rotation||0));const scale=c.scale/100*motion.scale*(extra.scale||1);ctx.scale(scale,scale);
 const fw=c.box?c.box.w/100*w:w,fh=c.box?c.box.h/100*h:h,fit=c.fit==='cover'?Math.max(fw/sw,fh/sh):Math.min(fw/sw,fh/sh);ctx.filter=colorFilter(c)+(extra.blur?' blur('+extra.blur+'px)':'');ctx.drawImage(src,-sw*fit/2,-sh*fit/2,sw*fit,sh*fit);ctx.restore();
}
function passage(ctx,p,t,tr,incoming,sources,w,h){
 const q=tr.progress,a=tr.previous,b=incoming,pulse=Math.sin(tr.linear*Math.PI),intensity=tr.intensity,blur=Math.min(w,h)*.025*intensity*pulse,vector={left:[-w,0],right:[w,0],up:[0,-h],down:[0,h]}[tr.direction];
 const draw=(clip,e={})=>visual(ctx,clip,t,sources.get(clip.id),w,h,{transition:true,...e});
 if(tr.type==='dip-black'){ctx.fillStyle='#000';ctx.fillRect(0,0,w,h);if(q<.5)draw(a,{alpha:1-q*2});else draw(b,{alpha:q*2-1});}
 else if(['slide-left','slide-up','whip','push'].includes(tr.type)){
  const cinematic=tr.type==='whip'||tr.type==='push',overscan=cinematic?1+pulse*.06*intensity:1;
  draw(a,{x:vector[0]*q,y:vector[1]*q,scale:overscan+(tr.type==='push'?q*.08*intensity:0),blur:tr.type==='whip'?blur:0});
  draw(b,{x:-vector[0]*(1-q),y:-vector[1]*(1-q),scale:overscan+(tr.type==='push'?(1-q)*.16*intensity:0),blur:tr.type==='whip'?blur:0});
 }else if(tr.type==='wipe'){draw(a);draw(b,{wipe:q,direction:tr.direction});}
 else if(tr.type==='iris'){draw(a);draw(b,{iris:q,direction:tr.direction,scale:1+(1-q)*.1*intensity});}
 else if(tr.type==='zoom'){draw(a,{scale:1+q*.45*intensity,blur:blur*.6});draw(b,{alpha:q,scale:1+(1-q)*.45*intensity,blur:blur*.6});}
 else if(tr.type==='defocus'){draw(a,{blur,scale:1+pulse*.05*intensity});draw(b,{alpha:q,blur,scale:1+pulse*.05*intensity});}
 else if(tr.type==='flash'){draw(a);draw(b,{alpha:q});ctx.save();ctx.globalAlpha=Math.pow(pulse,8)*.4*intensity;ctx.fillStyle='#fff8ec';ctx.fillRect(0,0,w,h);ctx.restore();}
 else{draw(a);draw(b,{alpha:q});}
}
export function renderLayers(ctx,p,t,sources){
 const w=ctx.canvas.width,h=ctx.canvas.height;ctx.save();ctx.globalAlpha=1;ctx.filter='none';ctx.fillStyle=p.background;ctx.fillRect(0,0,w,h);ctx.beginPath();ctx.rect(0,0,w,h);ctx.clip();
 const active=p.clips.filter(c=>t>=c.start-1e-7&&t<c.start+c.duration-1e-7&&p.tracks.find(x=>x.id===c.track)?.enabled);
 for(const track of p.tracks.filter(t=>t.type==='visual').map(t=>t.id).reverse()){const list=active.filter(c=>c.track===track&&['image','video'].includes(c.type)).sort((a,b)=>a.start-b.start),incoming=list.find(c=>transitionProgress(p,c,t)),tr=incoming?transitionProgress(p,incoming,t):null;let handled=false;for(const c of list){if(tr&&(c.id===incoming.id||c.id===tr.previous.id)){if(handled)continue;handled=true;passage(ctx,p,t,tr,incoming,sources,w,h);}else visual(ctx,c,t,sources.get(c.id),w,h);}}
 for(const original of active.filter(c=>['text','caption'].includes(c.type)).sort((a,b)=>(a.type==='caption')-(b.type==='caption')||a.start-b.start)){
  const c=animateClip(original,t);ctx.save();const prog=clamp((t-c.start)/.4);ctx.globalAlpha=clamp(opacity(c,t)*(c.animation==='fade-up'?prog:1));ctx.translate(c.x/100*w,c.y/100*h+(c.animation==='fade-up'?(1-prog)*h*.04:0));ctx.rotate(c.rotation*Math.PI/180);const entry=c.animation==='pop'?.85+.15*(1-Math.pow(1-prog,3)):1;ctx.scale(c.scale/100*entry,c.scale/100*entry);
  if(c.type==='caption')drawCaption(ctx,c,t,w,h);else{const font=Math.min(w,h)*c.fontSize/100;ctx.font=`${c.weight||700} ${font}px ${fontStack(c.fontFamily)}`;ctx.fillStyle=c.color;ctx.textAlign=c.align||'center';ctx.textBaseline='middle';const text=c.animation==='typewriter'?c.text.slice(0,Math.floor(c.text.length*clamp((t-c.start)/Math.min(2,c.duration*.7)))):c.text,lines=text.split('\n');ctx.shadowColor='#0006';ctx.shadowBlur=font*.06;for(let i=0;i<lines.length;i++)ctx.fillText(lines[i],0,(i-(lines.length-1)/2)*font*1.12,w*.95);}ctx.restore();
 }ctx.restore();
}
