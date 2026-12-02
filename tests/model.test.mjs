import test from 'node:test';
import assert from 'node:assert/strict';
import {blankProject,makeClip,splitClip,duration,activeClips,validateProject,projectSize,opacityAt} from '../dist/model.js';

test('a split preserves source offsets and the original total duration',()=>{
 const c={...makeClip({id:'video',type:'video',duration:20,name:'film'},'v1',2),offset:4,duration:10};
 const [left,right]=splitClip(c,6);
 assert.equal(left.start,2);assert.equal(left.duration,4);assert.equal(right.start,6);assert.equal(right.offset,8);assert.equal(right.duration,6);assert.notEqual(left.id,right.id);
 assert.equal(left.duration+right.duration,c.duration);assert.equal(splitClip(c,2),null);assert.equal(splitClip(c,12),null);
});
test('cuts have exclusive ends and disabled tracks are not rendered',()=>{
 const p=blankProject();const a={id:'v',type:'video',duration:6,name:'video'};
 p.clips=[makeClip(a,'v1',0),makeClip(a,'v1',6)];assert.equal(activeClips(p,6).length,1);assert.equal(activeClips(p,6)[0].start,6);assert.equal(duration(p),12);
 p.tracks.find(t=>t.id==='v1').enabled=false;assert.deepEqual(activeClips(p,6),[]);
});
test('portrait, landscape, and square exports keep even codec-compatible dimensions',()=>{
 assert.deepEqual(projectSize('16:9',1080),{width:1920,height:1080});assert.deepEqual(projectSize('9:16',720),{width:720,height:1280});assert.deepEqual(projectSize('1:1',480),{width:480,height:480});
});
test('restored media clips cannot extend past the source, and missing references are discarded',()=>{
 const p=blankProject();p.assets=[{id:'video',name:'film',type:'video',duration:10}];
 p.clips=[{...makeClip(p.assets[0],'v1'),offset:8,duration:50},{...makeClip({id:'missing',type:'video',duration:3},'v1')}];
 const restored=validateProject(p);assert.equal(restored.clips.length,1);assert.equal(restored.clips[0].duration,2);
});
test('project import sanitizes numeric values, colors, and external asset URLs',()=>{
 const p=blankProject();p.background='url(https://bad.example)';p.ratio='4:0';p.assets=[{id:'asset',name:'pic',type:'image',duration:5,demoPath:'https://bad.example/file'}];p.clips=[{...makeClip(p.assets[0],'v1'),start:-50,opacity:900,scale:-5,x:Infinity}];
 const clean=validateProject(p);assert.equal(clean.background,'#101014');assert.equal(clean.ratio,'16:9');assert.equal(clean.assets[0].demoPath,undefined);assert.equal(clean.clips[0].start,0);assert.equal(clean.clips[0].opacity,100);assert.equal(clean.clips[0].scale,1);assert.equal(clean.clips[0].x,50);assert.throws(()=>validateProject({version:2}));
});
test('fades use timeline time and clip opacity',()=>{
 const c={start:2,duration:8,opacity:50,fadeIn:2,fadeOut:2};assert.equal(opacityAt(c,2),0);assert.equal(opacityAt(c,3),.25);assert.equal(opacityAt(c,6),.5);assert.equal(opacityAt(c,9),.25);
});
