import test from 'node:test';
import assert from 'node:assert/strict';
import {makeCaption,parseSrt,writeSrt,sanitizeWords,estimateWords,scaleWordTimings,captionsOverlap} from '../dist/captions.js';
import {blankProject,validateProject,splitClip,makeClip,timecode} from '../dist/model.js';
import {TRANSITIONS,setTransition,transitionFor,transitionProgress,clipGainAt} from '../dist/transitions.js';
test('time display keeps exact decimal cue boundaries',()=>{assert.equal(timecode(6.1),'00:06.10');assert.equal(timecode(14.2),'00:14.20');assert.equal(timecode(60.1),'01:00.10');});
test('SRT round trip preserves milliseconds, unicode, and line breaks',()=>{
 const source='\uFEFF1\r\n00:00:00,125 --> 00:00:02,875\r\nOlá, Casa Góes!\r\nUma nova história.\r\n\r\n2\r\n00:00:03,000 --> 00:00:04,500\r\nVenha celebrar.';
 const cues=parseSrt(source);const clips=cues.map(c=>makeCaption(c.text,c.start,c.duration));assert.deepEqual(parseSrt(writeSrt(clips)),cues);
});
test('SRT rejects overlaps, impossible times, empty text and excessive size',()=>{
 for(const bad of ['1\n00:00:00,000 --> 00:00:03,000\na\n\n2\n00:00:02,000 --> 00:00:04,000\nb','1\n00:61:00,000 --> 00:62:00,000\na','1\n00:00:00,000 --> 00:00:02,000','x'.repeat(2000001)])assert.throws(()=>parseSrt(bad));
});
test('manual word timings reject overlaps and mismatched text',()=>{
 const words=[{text:'Casa',start:0,end:.5},{text:'Góes',start:.6,end:1}];assert.deepEqual(sanitizeWords(words,'Casa Góes',1),words);assert.equal(sanitizeWords([{...words[0],end:.8},words[1]],'Casa Góes',1),null);assert.equal(sanitizeWords(words,'Outra frase',1),null);
});
test('resizing and splitting captions retains bounded word timing',()=>{
 const c=makeCaption('Casa Góes celebra com você',1,4,'karaoke');c.words=estimateWords(c.text,4);assert.equal(scaleWordTimings(c,8).at(-1).end,8);
 const [a,b]=splitClip(c,3);for(const x of [a,b])assert.ok(sanitizeWords(x.words,x.text,x.duration));assert.equal(a.duration+b.duration,4);assert.equal(b.start,3);
});
test('caption project restore preserves manual style and word timing',()=>{
 const p=blankProject(),c=makeCaption('Casa Góes',0,2,'highlight');c.wordTiming='manual';c.highlightColor='#d8b76b';p.clips=[c];const restored=validateProject(p).clips[0];assert.equal(restored.captionStyle,'highlight');assert.equal(restored.wordTiming,'manual');assert.deepEqual(restored.words,c.words);assert.equal(restored.highlightColor,'#d8b76b');assert.equal(captionsOverlap([c],[makeCaption('Outra',1,2)]),true);
});
function scenes(){const p=blankProject(),asset={id:'a',name:'video',type:'video',duration:6};p.assets=[asset];p.clips=[makeClip(asset,'v1',0),makeClip(asset,'v1',6),makeCaption('Imóvel',8,2)];return p;}
test('all six transitions create real overlap and removal restores cut',()=>{
 for(const {id}of TRANSITIONS){const p=scenes(),next=p.clips[1];setTransition(p,next.id,id,.8);assert.equal(next.start,5.2);assert.ok(Math.abs(transitionFor(p,next).duration-.8)<1e-9);assert.ok(Math.abs(transitionProgress(p,next,5.6).progress-.5)<1e-9);assert.equal(p.clips[2].start,8);setTransition(p,next.id,'none');assert.equal(next.start,6);assert.equal(next.transition,undefined);}
});
test('transition validation rejects gaps and first scene',()=>{
 const p=scenes();assert.throws(()=>setTransition(p,p.clips[0].id,'dissolve',.8));p.clips[1].start=9;assert.throws(()=>setTransition(p,p.clips[1].id,'wipe',.8));
});
test('transition duration bounded by source and shared gain crossfades',()=>{
 const p=scenes(),a=p.clips[0],b=p.clips[1];a.fadeIn=a.fadeOut=b.fadeIn=b.fadeOut=0;setTransition(p,b.id,'dissolve',.8);assert.ok(Math.abs(clipGainAt(p,a,5.6)-.5)<1e-9);assert.ok(Math.abs(clipGainAt(p,b,5.6)-.5)<1e-9);setTransition(p,b.id,'zoom',30);assert.equal(b.transition.duration,3);
});
