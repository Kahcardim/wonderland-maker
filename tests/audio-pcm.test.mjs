import test from 'node:test';
import assert from 'node:assert/strict';
import {pcm16Stereo,hasNativeAac} from '../dist/audio-pcm.js';
const buffer=channels=>({length:channels[0].length,numberOfChannels:channels.length,getChannelData:i=>new Float32Array(channels[i])});
test('PCM16 preserves stereo order and signed endpoints in little-endian format',()=>{const bytes=pcm16Stereo(buffer([[-1,0,.5],[1,-.5,0]]));assert.equal(bytes.byteLength,12);const view=new DataView(bytes);assert.deepEqual(Array.from({length:6},(_,i)=>view.getInt16(i*2,true)),[-32768,32767,0,-16384,16384,0]);});
test('PCM16 duplicates mono, limits overload and removes non-finite samples',()=>{const bytes=pcm16Stereo(buffer([[2,-2,NaN,Infinity]]));const view=new DataView(bytes);assert.deepEqual(Array.from({length:8},(_,i)=>view.getInt16(i*2,true)),[32767,32767,-32768,-32768,0,0,0,0]);});
test('absence of a native AudioEncoder selects the local AAC path',async()=>{assert.equal(typeof AudioEncoder,'undefined');assert.equal(await hasNativeAac(),false);});
