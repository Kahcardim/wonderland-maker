import {makeClip,uid} from './model.js?v=0.5.2';
export const LAYOUTS=[
{id:'full',name:'Tela inteira',description:'Cena preenchida, com título central e espaço para legendas.',shape:'full'},
{id:'lower',name:'Entrevista · nome e função',description:'Nome editorial e função no terço inferior.',shape:'lower'},
{id:'split',name:'Duas cenas lado a lado',description:'Comparação com duas mídias e cortes independentes.',shape:'split'},
{id:'stack',name:'Duas cenas empilhadas',description:'Demonstração vertical ou antes e depois.',shape:'stack'},
{id:'frame',name:'Moldura editorial',description:'Imagem com respiro, título acima e assinatura abaixo.',shape:'frame'},
{id:'brand',name:'Encerramento de marca',description:'Chamada de ação com a cor e a assinatura do projeto.',shape:'brand'}];
const title=(text,start,length,x,y,size,color='#ffffff')=>({...makeClip({type:'text',name:text},'t1',start),id:uid(),text,duration:length,x,y,fontSize:size,fontFamily:'Open Sans',weight:700,color,align:'center',animation:'fade-up',fadeOut:.2});
export function applyLayout(p,id,selection,time=0){const spec=LAYOUTS.find(x=>x.id===id);if(!spec)throw Error('Layout desconhecido.');const selected=p.clips.find(c=>c.id===selection&&['image','video'].includes(c.type)),visuals=p.clips.filter(c=>['image','video'].includes(c.type)).sort((a,b)=>a.start-b.start),c=selected||visuals.find(c=>time>=c.start&&time<c.start+c.duration)||visuals[0],start=c?.start??time,length=c?.duration??5,color=p.brand?.color||'#d6b578';if(!c&&!['brand','lower'].includes(id))throw Error('Adicione uma foto ou vídeo antes de aplicar este layout.');const additions=[];
 if(c){delete c.keyframes;delete c.motion;delete c.box;Object.assign(c,{x:50,y:50,scale:100,rotation:0,fit:'cover'});}
 if(['split','stack'].includes(id)){const a=p.assets.find(a=>a.id!==c.assetId&&['video','image'].includes(a.type));if(!a)throw Error('Importe pelo menos duas mídias visuais diferentes para este layout.');let track=p.tracks.find(t=>t.type==='visual'&&t.id!==c.track);if(!track){if(p.tracks.length>=24)throw Error('Limite de faixas.');track={id:'layout-'+uid(),name:'Segunda cena',type:'visual',enabled:true};p.tracks.unshift(track);}const b=makeClip(a,track.id,start);b.duration=Math.min(length,a.type==='video'?a.duration:length);b.fit='cover';if(id==='split'){c.box={x:0,y:0,w:49,h:100};c.x=24.5;b.box={x:51,y:0,w:49,h:100};b.x=75.5;}else{c.box={x:0,y:0,w:100,h:49};c.y=24.5;b.box={x:0,y:51,w:100,h:49};b.y=75.5;}additions.push(b);}
 if(id==='lower'){additions.push(title('Nome da pessoa',start,length,50,77,6,color),title('FUNÇÃO · ASSINATURA',start,length,50,84,2.8));}
 if(id==='full')additions.push(title('Sua próxima história.',start,Math.min(length,4),50,35,9));
 if(id==='frame'){c.box={x:8,y:21,w:84,h:58};additions.push(title('UM MOMENTO ESPECIAL',start,length,50,12,3.7,color),title(p.brand?.name||'FEITO POR VOCÊ',start,length,50,89,3,color));}
 if(id==='brand'){if(c){c.brightness=55;}additions.push(title('Vamos celebrar?',start,length,50,42,10,color),title(p.brand?.name||'SUA MARCA',start,length,50,58,4.5),title('Saiba mais · entre em contato',start,length,50,70,3.2));}
 if(p.clips.length+additions.length>500)throw Error('Limite de 500 clipes.');p.clips.push(...additions);return {start,length};}
