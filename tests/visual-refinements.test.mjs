import test from 'node:test';
import assert from 'node:assert/strict';
import {makeCaption,captionBlock,applyCaptionPreset} from '../dist/captions.js';
import {motionAt,normalizeMotion,ease} from '../dist/motion.js';
import {blankProject,makeClip,validateProject} from '../dist/model.js';
import {setTransition,transitionProgress} from '../dist/transitions.js';
test('caption blocks follow manual timing without repeating or omitting words',()=>{
 const c=makeCaption('Cada detalhe faz parte da sua história',0,7,'creator');c.words=c.text.split(' ').map((text,i)=>({text,start:i,end:i+1}));
 assert.equal(captionBlock(c,.5).words.map(w=>w.text).join(' '),'Cada detalhe faz');assert.equal(captionBlock(c,3.1).words.map(w=>w.text).join(' '),'parte da');assert.equal(captionBlock(c,6.5).words.map(w=>w.text).join(' '),'sua história');
});
test('caption typography and composition survive project import',()=>{
 const p=blankProject(),c=makeCaption('Sua próxima história começa aqui',0,5,'editorial');c.eyebrow='CASA GÓES';c.maxWords=5;p.clips=[c];const restored=validateProject(p).clips[0];assert.equal(restored.fontFamily,'Noto Serif');assert.equal(restored.eyebrow,'CASA GÓES');assert.equal(restored.maxWords,5);assert.equal(restored.captionStyle,'editorial');
});
test('preset changes keep text and manually adjusted timing',()=>{
 const c=makeCaption('Casa Góes',2,4,'classic');c.wordTiming='manual';c.words=[{text:'Casa',start:0,end:1},{text:'Góes',start:2,end:4}];const words=structuredClone(c.words);applyCaptionPreset(c,'creator');assert.equal(c.start,2);assert.equal(c.duration,4);assert.equal(c.text,'Casa Góes');assert.deepEqual(c.words,words);assert.equal(c.wordTiming,'manual');
});
test('photo pans stay within overscan bounds and reverse direction',()=>{
 const c={start:2,duration:8,motion:{type:'pan-left',amount:10,easing:'linear'}};const first=motionAt(c,2),last=motionAt(c,10);assert.equal(first.scale,1.1);assert.equal(first.x,.05);assert.equal(last.x,-.05);assert.ok(Math.abs(motionAt(c,6).x)<1e-9);c.motion.type='pan-right';assert.equal(motionAt(c,2).x,-.05);assert.equal(motionAt(c,10).x,.05);assert.deepEqual(motionAt({...c,motion:{type:'none'}},5),{scale:1,x:0,y:0});
});
test('zoom and easing use clip time and stable endpoints',()=>{
 const c={start:3,duration:5,motion:{type:'zoom-in',amount:20,easing:'cinematic'}};assert.equal(motionAt(c,0).scale,1);assert.equal(motionAt(c,8).scale,1.2);for(const curve of ['smooth','cinematic','snappy','linear']){assert.equal(ease(-1,curve),0);assert.equal(ease(2,curve),1);}assert.ok(ease(.25,'snappy')>ease(.25,'cinematic'));
});
test('transition direction and curve persist when duration changes',()=>{
 const p=blankProject(),a={id:'v',name:'Cena',type:'video',duration:6};p.assets=[a];p.clips=[makeClip(a,'v1',0),makeClip(a,'v1',6)];const c=p.clips[1];setTransition(p,c.id,'whip',.8,{direction:'right',easing:'cinematic',intensity:.8});setTransition(p,c.id,'whip',.5);const restored=validateProject(p),tr=restored.clips[1].transition;assert.equal(tr.direction,'right');assert.equal(tr.easing,'cinematic');assert.equal(tr.intensity,.8);assert.equal(c.start,5.5);assert.equal(transitionProgress(p,c,5.75).progress,.5);
});
test('invalid motion and caption composition cannot escape import bounds',()=>{
 assert.equal(normalizeMotion({type:'external',amount:1000}).type,'none');const p=blankProject(),c=makeCaption('Teste',0,1,'creator');c.maxWords=999;c.maxLines=99;c.outline=-10;c.eyebrow='x'.repeat(200);p.clips=[c];const r=validateProject(p).clips[0];assert.equal(r.maxWords,12);assert.equal(r.maxLines,3);assert.equal(r.outline,0);assert.equal(r.eyebrow.length,60);
});
