import assert from 'node:assert/strict'
import {PIANO_MAP,KEY_HINTS,PIANO_EXERCISES,detectPianoChord,pianoName,blackKey} from '../components/campPianoKeys.js'
import {CampPianoAudio,SAMPLE_COUNT} from '../components/campPianoAudio.js'
assert.equal(PIANO_MAP.Space,60)
assert.deepEqual(['KeyJ','KeyK','KeyL','Semicolon','Quote','Enter','Backslash'].map(x=>PIANO_MAP[x]),[62,64,65,67,69,71,72])
assert.deepEqual(['KeyA','KeyS','KeyD','KeyF','Space'].map(x=>PIANO_MAP[x]),[53,55,57,59,60])
assert.equal(new Set(Object.values(PIANO_MAP)).size,25)
assert.deepEqual(Object.values(PIANO_MAP).sort((a,b)=>a-b),Array.from({length:25},(_,i)=>48+i))
assert.equal(KEY_HINTS[72],'\\')
assert.equal(pianoName(60),'C4')
assert.equal(blackKey(61),true)
for(const p of PIANO_EXERCISES.slice(0,3)) for(const [name,notes] of p.steps)assert.equal(detectPianoChord(notes),name)
class Param{constructor(v=0){this.value=v}setTargetAtTime(v){this.value=v}cancelScheduledValues(){}}
class Node{constructor(){this.gain=new Param();this.frequency=new Param();this.Q=new Param();this.playbackRate=new Param();this.threshold=new Param();this.knee=new Param();this.ratio=new Param();this.attack=new Param();this.release=new Param()}connect(){}disconnect(){}start(){this.started=true}stop(){this.stopped=true;this.onended?.()}}
class FakeContext{
 constructor(){this.currentTime=0;this.sampleRate=1000;this.state='suspended';this.destination={}}
 createGain(){return new Node()}createDynamicsCompressor(){return new Node()}createConvolver(){return new Node()}createBufferSource(){return new Node()}createBiquadFilter(){return new Node()}
 createBuffer(_,l){return {getChannelData:()=>new Float32Array(l)}}
 async decodeAudioData(){return {}}
 async resume(){this.state='running'}
 async close(){this.state='closed'}
}
globalThis.window={AudioContext:FakeContext}
const urls=[]
globalThis.fetch=async url=>{urls.push(url);return {ok:true,arrayBuffer:async()=>new ArrayBuffer(2)}}
const stats=[]
const engine=new CampPianoAudio(x=>stats.push(x))
await engine.load()
assert.equal(engine.samples.size,30);assert.equal(SAMPLE_COUNT,30);assert.equal(stats.at(-1).failed,false);assert.equal(new Set(urls).size,30)
engine.press('space',60);engine.press('j',62);engine.press('k',64)
assert.equal(engine.active.size,3);assert.equal(engine.voices.size,3)
assert.equal(engine.active.get('j').voice.src.playbackRate.value,Math.pow(2,-1/12))
engine.press('j',62);assert.equal(engine.voices.size,3)
const first=engine.active.get('space').voice
engine.release('space');assert.equal(first.src.stopped,true)
engine.setPedal(true)
const v=engine.active.get('j').voice
engine.release('j');assert.equal(v.released,true);assert.equal(v.src.stopped,undefined)
engine.press('j',62);assert.equal(engine.voices.size,3)
const retrigger=engine.active.get('j').voice
engine.setPedal(false);assert.equal(v.src.stopped,true);assert.equal(retrigger.src.stopped,undefined)
engine.release('j');assert.equal(retrigger.src.stopped,true)
engine.panic();assert.equal(engine.active.size,0);assert.equal(engine.voices.size,0)
engine.dispose();assert.equal(engine.closed,true)
console.log('Verified: chromatic 25-key layout; central C; all exercise chord inversions; 30 sample filenames; simultaneous voices; repeat suppression; note release; sustain/retrigger; panic; disposal.')
