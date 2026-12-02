import {ease} from './motion.js?v=0.5.2';
const bounds={x:[-100,200,50],y:[-100,200,50],scale:[1,500,100],rotation:[-360,360,0],opacity:[0,100,100]};
const limit=(v,a,b,f)=>Number.isFinite(Number(v))?Math.max(a,Math.min(b,Number(v))):f;
export function normalizeKeyframes(raw,base={}){
 if(!Array.isArray(raw))return [];
 const points=new Map();for(const r of raw.slice(0,60)){if(!r||!Number.isFinite(Number(r.at)))continue;const at=limit(r.at,0,1,0),point={at,easing:['linear','smooth','cinematic','snappy'].includes(r.easing)?r.easing:'smooth'};for(const [key,[min,max,fallback]] of Object.entries(bounds))point[key]=limit(r[key],min,max,base[key]??fallback);point.curveStart=limit(r.curveStart,0,1,0);point.curveEnd=limit(r.curveEnd,point.curveStart,1,1);points.set(at,point);}return [...points.values()].sort((a,b)=>a.at-b.at);
}
export function transformAt(c,progress){
 const points=normalizeKeyframes(c.keyframes,c);if(!points.length)return c;
 const p=limit(progress,0,1,0);let a=points[0],b=points.at(-1);if(p<=a.at)return {...c,...a};if(p>=b.at)return {...c,...b};
 for(let i=1;i<points.length;i++)if(points[i].at>=p){a=points[i-1];b=points[i];break;}
 const local=(p-a.at)/(b.at-a.at),lo=ease(a.curveStart,a.easing),hi=ease(a.curveEnd,a.easing),q=hi===lo?local:(ease(a.curveStart+(a.curveEnd-a.curveStart)*local,a.easing)-lo)/(hi-lo),out={...c};for(const key of Object.keys(bounds))out[key]=a[key]+(b[key]-a[key])*q;return out;
}
export const animateClip=(c,time)=>transformAt(c,(time-c.start)/c.duration);
export function sliceKeyframes(c,start,end){
 const points=normalizeKeyframes(c.keyframes,c);if(!points.length)return [];
 const out=[];
 const position=v=>{const p=transformAt(c,v);return Object.fromEntries(Object.keys(bounds).map(k=>[k,p[k]]));};
 const edges=[...(start>=points[0].at&&start<=points.at(-1).at?[start]:[]),...points.filter(p=>p.at>start&&p.at<end).map(p=>p.at),...(end>=points[0].at&&end<=points.at(-1).at?[end]:[])];if(!edges.length)return [{...position(start),at:0,easing:'linear',curveStart:0,curveEnd:1}];
 for(let i=0;i<edges.length;i++){const v=edges[i],next=edges[i+1],point={...position(v),at:(v-start)/(end-start),easing:'linear',curveStart:0,curveEnd:1};
  if(next!==undefined){const a=[...points].reverse().find(p=>p.at<=v)||points[0],b=points.find(p=>p.at>v);if(b&&v>=a.at){point.easing=a.easing;point.curveStart=a.curveStart+(a.curveEnd-a.curveStart)*(v-a.at)/(b.at-a.at);point.curveEnd=a.curveStart+(a.curveEnd-a.curveStart)*(Math.min(next,b.at)-a.at)/(b.at-a.at);}}
  out.push(point);
 }return out;
}
export function keyframePanel(c,root,api){
 if(!c||c.type==='audio')return;
 const points=normalizeKeyframes(c.keyframes,c),progress=Math.max(0,Math.min(1,(api.time()-c.start)/c.duration)),sample=transformAt(c,progress),section=document.createElement('section');section.className='inspector-section';
 section.innerHTML=`<h3 class="section-heading">Animação por pontos-chave</h3><p class="hint">Defina posição, escala, giro e transparência em qualquer momento da cena.</p><label class="field">Momento na cena (%)<input id="kf-at" type="number" min="0" max="100" step=".1" value="${+(progress*100).toFixed(1)}"></label><div class="field-row">${[['x','Posição X (%)'],['y','Posição Y (%)'],['scale','Escala (%)'],['rotation','Rotação (°)'],['opacity','Opacidade (%)']].map(([key,name])=>`<label class="field">${name}<input id="kf-${key}" type="number" min="${bounds[key][0]}" max="${bounds[key][1]}" step=".1" value="${+Number(sample[key]).toFixed(2)}"></label>`).join('')}</div><label class="field">Curva até o próximo ponto<select id="kf-easing"><option value="smooth">Suave</option><option value="linear">Linear</option><option value="cinematic">Aceleração e desaceleração</option><option value="snappy">Saída rápida</option></select></label><button id="kf-save" class="button subtle compact full">Salvar ponto-chave</button><div class="keyframe-list">${points.map((p,i)=>`<div><button data-kf-jump="${i}" class="text-button">${+(p.at*100).toFixed(1)}% · escala ${+p.scale.toFixed(1)}%</button><button data-kf-delete="${i}" class="text-button" aria-label="Excluir ponto-chave ${i+1}">Excluir</button></div>`).join('')}</div><button id="kf-preview" class="text-button full" ${points.length?'':'disabled'}>Reproduzir animação</button><p class="hint">Até 60 pontos por camada. Os momentos são proporcionais à duração da cena. Sem pontos, valem os ajustes de transformação.</p>`;
 root.append(section);
 section.querySelector('#kf-save').onclick=()=>{try{const point={at:Number(section.querySelector('#kf-at').value)/100,easing:section.querySelector('#kf-easing').value};for(const key of Object.keys(bounds)){const value=Number(section.querySelector('#kf-'+key).value);if(!Number.isFinite(value))throw Error('Preencha os valores do ponto.');point[key]=value;}if(!Number.isFinite(point.at)||point.at<0||point.at>1)throw Error('Momento deve ficar entre 0 e 100%.');if(points.length>=60&&!points.some(p=>p.at===point.at))throw Error('Limite de 60 pontos por camada.');api.checkpoint();c.keyframes=normalizeKeyframes([...points.filter(p=>Math.abs(p.at-point.at)>.00005),point],c);api.seek(c.start+point.at*c.duration);api.refresh();api.notify('Ponto-chave salvo.');}catch(e){api.notify(e.message,true);}};
 section.querySelectorAll('[data-kf-jump]').forEach(b=>b.onclick=()=>{const p=points[Number(b.dataset.kfJump)];api.seek(c.start+p.at*c.duration);for(const key of ['at',...Object.keys(bounds)])section.querySelector('#kf-'+key).value=key==='at'?p.at*100:p[key];section.querySelector('#kf-easing').value=p.easing;});
 section.querySelectorAll('[data-kf-delete]').forEach(b=>b.onclick=()=>{api.checkpoint();c.keyframes=points.filter((_,i)=>i!==Number(b.dataset.kfDelete));api.refresh();});section.querySelector('#kf-preview').onclick=()=>api.preview(c.start,c.duration);
}
