'use client'
// 目标路径：components/CampfireGuitar.js
// 篝火 · 吉他：左手在和弦轮上选和弦，右手在琴弦上划过。
// 每一根弦在手指（或鼠标、手柄右摇杆）划过它的那一刻单独发声：慢慢划是一根一根的拨弦，快速划过就是扫弦，
// 划得越快声音越亮；轻点一根弦就只拨那一根。和弦轮也能用手柄左摇杆推选，L1 / R1 换一组和弦。
// 音色用民谣吉他采样（tonejs-instruments），采样没加载好之前用 Karplus-Strong 拨弦合成顶上，第一下就有声音。

import { useEffect, useRef, useState, useCallback } from 'react'
import { pitch as noteName, tuning, direction, labels, voicing, chordTypes, bankKeys, bankNavigation, bankDestination, stringIndex } from './campKeys'
import CampPractice from './CampPractice'
import * as Tone from 'tone'

const GUITAR_BASE_URL = 'https://nbrosowsky.github.io/tonejs-instruments/samples/guitar-acoustic/'
const GUITAR_URLS = {
  'F2': 'F2.mp3', 'G#2': 'Gs2.mp3', 'B2': 'B2.mp3',
  'D3': 'D3.mp3', 'F3': 'F3.mp3', 'G#3': 'Gs3.mp3', 'B3': 'B3.mp3',
  'D4': 'D4.mp3', 'F4': 'F4.mp3', 'G#4': 'Gs4.mp3', 'B4': 'B4.mp3',
  'D5': 'D5.mp3',
}

// 标准调弦，六根弦从低到高：E2 A2 D3 G3 B3 E4。null 表示这根弦不弹（闷音）
const OPEN = ['E2', 'A2', 'D3', 'G3', 'B3', 'E4']
const CHORD_LIB = {
  Cm: {shape:'x35543',notes:[null,'C3','G3','C4','D#4','G4']},
  C: { shape: 'x32010', notes: [null, 'C3', 'E3', 'G3', 'C4', 'E4'] },
  G: { shape: '320003', notes: ['G2', 'B2', 'D3', 'G3', 'B3', 'G4'] },
  Am: { shape: 'x02210', notes: [null, 'A2', 'E3', 'A3', 'C4', 'E4'] },
  Em: { shape: '022000', notes: ['E2', 'B2', 'E3', 'G3', 'B3', 'E4'] },
  F: { shape: '133211', notes: ['F2', 'C3', 'F3', 'A3', 'C4', 'F4'] },
  Dm: { shape: 'xx0231', notes: [null, null, 'D3', 'A3', 'D4', 'F4'] },
  D: { shape: 'xx0232', notes: [null, null, 'D3', 'A3', 'D4', 'F#4'] },
  A: { shape: 'x02220', notes: [null, 'A2', 'E3', 'A3', 'C#4', 'E4'] },
  Bm: { shape: 'x24432', notes: [null, 'B2', 'F#3', 'B3', 'D4', 'F#4'] },
  'F#m': { shape: '244222', notes: ['F#2', 'C#3', 'F#3', 'A3', 'C#4', 'F#4'] },
  Cadd9: { shape: 'x32033', notes: [null, 'C3', 'E3', 'G3', 'D4', 'G4'] },
  Em7: { shape: '022033', notes: ['E2', 'B2', 'E3', 'G3', 'D4', 'G4'] },
  Dsus4: { shape: 'xx0233', notes: [null, null, 'D3', 'A3', 'D4', 'G4'] },
  Am7: { shape: 'x02010', notes: [null, 'A2', 'E3', 'G3', 'C4', 'E4'] },
  Dsus2: { shape: 'xx0230', notes: [null, null, 'D3', 'A3', 'D4', 'E4'] },
  Asus2: { shape: 'x02200', notes: [null, 'A2', 'E3', 'A3', 'B3', 'E4'] },
}
// W begins at C; the following six positions follow the natural root letters clockwise.
export const CHORD_GROUPS = [
  {"id":"live","label":"八向","chords":["C","Dm","Em","F","G","Am","Bm","Cm"]},
  {"id":"C","label":"C 调","chords":["C","Dm","Em","F","G","Am","Bdim","Cadd9"]},
  {"id":"G","label":"G 调","chords":["C","D","Em","F#dim","G","Am","Bm","G7"]},
  {"id":"D","label":"D 调","chords":["C","D","Em","F#m","G","A","Bm","C#dim"]},
  {"id":"A","label":"A 调","chords":["C","D","E","F#m","G#dim","A","Bm","C#m"]},
  {"id":"E","label":"E 调","chords":["C","D#dim","E","F#m","G#m","A","B","C#m"]},
  {"id":"F","label":"F 调","chords":["C","Dm","Edim","F","Gm","Am","Bb","C7"]},
  {"id":"minorA","label":"A 小调","chords":["C","Dm","Em","F","G","Am","Bdim","E7"]},
  {"id":"minorC","label":"C 小调","chords":["Cm","Ddim","Eb","Fm","Gm","Ab","Bb","G7"]},
  {"id":"folk","label":"夜色","chords":["Cadd9","Dsus4","Em7","Fmaj7","G","Am7","Bm7","Asus2"]},
  {"id":"jazz","label":"爵士 C","chords":["Cmaj7","Dm7","Em7","Fmaj7","G7","Am7","Bm7b5","A7"]},
  {"id":"swing","label":"爵士 G","chords":["Cmaj7","D7","Em7","F#m7b5","Gmaj7","Am7","Bm7","B7"]},
  {"id":"blue","label":"蓝调 A","chords":["C7","D7","E7","F7","G7","A7","B7","C#7"]},
  {"id":"major","label":"大三和弦","chords":["C","D","E","F","G","A","B","Bb"]},
  {"id":"minor","label":"小三和弦","chords":["Cm","Dm","Em","Fm","Gm","Am","Bm","Bbm"]},
  {"id":"power","label":"摇滚五度","chords":["C5","D5","E5","F5","G5","A5","B5","Bb5"]},
  {"id":"dom7","label":"属七与九和弦","chords":["C7","D7","E7","F7","G7","A7","B7","Bb7"]},
  {"id":"maj7","label":"大七与大九","chords":["Cmaj7","Dmaj7","Emaj7","Fmaj7","Gmaj7","Amaj7","Bmaj7","Bbmaj7"]},
  {"id":"min7","label":"小七与小九","chords":["Cm7","Dm7","Em7","Fm7","Gm7","Am7","Bm7","Bbm7"]},
  {"id":"add9","label":"Add9 / mAdd9","chords":["Cadd9","Dadd9","Eadd9","Fadd9","Gadd9","Aadd9","Badd9","Bbadd9"]},
  {"id":"add11","label":"Add11 / mAdd11","chords":["Cadd11","Dadd11","Eadd11","Fadd11","Gadd11","Aadd11","Badd11","Bbadd11"]},
  {"id":"sus","label":"Sus2 / Sus4","chords":["Csus2","Dsus2","Esus2","Fsus2","Gsus2","Asus2","Bsus2","Bbsus2"]},
  {"id":"six","label":"六和弦 / 6·9","chords":["C6","D6","E6","F6","G6","A6","B6","Bb6"]},
  {"id":"dim","label":"减三 / 减七","chords":["Cdim","Ddim","Edim","Fdim","Gdim","Adim","Bdim","Bbdim"]},
  {"id":"altered","label":"变化属和弦","chords":["C7b9","D7b9","E7b9","F7b9","G7b9","A7b9","B7b9","Bb7b9"]},
  {"id":"extended","label":"十一 / 十三","chords":["C11","D11","E11","F11","G11","A11","B11","Bb11"]},
  {"id":"minorExt","label":"小十一 / 小十三","chords":["Cm11","Dm11","Em11","Fm11","Gm11","Am11","Bm11","Bbm11"]},
  {"id":"majorExt","label":"大九 / 大十三","chords":["Cmaj9","Dmaj9","Emaj9","Fmaj9","Gmaj9","Amaj9","Bmaj9","Bbmaj9"]},
  {"id":"aug","label":"增三 / 属七升五","chords":["Caug","Daug","Eaug","Faug","Gaug","Aaug","Baug","Bbaug"]},
  {"id":"minorSix","label":"小六 / 小大七","chords":["Cm6","Dm6","Em6","Fm6","Gm6","Am6","Bm6","Bbm6"]},
  {"id":"halfDim","label":"半减七 / 属七降五","chords":["Cm7b5","Dm7b5","Em7b5","Fm7b5","Gm7b5","Am7b5","Bm7b5","Bbm7b5"]},
  {"id":"custom","label":"自定义","chords":["C","Dm","Em","F","G","Am","Bm","Cm"]}
]
const extensions={
  "live":["Cmaj7","Dm7","Em7","Fmaj7","G7","Am7","Bm7","Cm7"],
  "C":["Cmaj7","Dm7","Em7","Fmaj7","G7","Am7","Bm7b5","C6/9"],
  "G":["Cmaj7","D7","Em7","F#m7b5","Gmaj7","Am7","Bm7","Gadd9"],
  "D":["Cmaj7","Dmaj7","Em7","F#m7","Gmaj7","A7","Bm7","C#m7b5"],
  "A":["Cmaj7","Dmaj7","E7","F#m7","G#m7b5","Amaj7","Bm7","C#m7"],
  "E":["Cmaj7","D#m7b5","Emaj7","F#m7","G#m7","Amaj7","B7","C#m7"],
  "F":["C7","Dm7","Em7b5","Fmaj7","Gm7","Am7","Bbmaj7","C9"],
  "minorA":["Cmaj7","Dm7","Em7","Fmaj7","G7","Am7","Bm7b5","E7b9"],
  "minorC":["Cm7","Dm7b5","Ebmaj7","Fm7","Gm7","Abmaj7","Bb7","G7b9"],
  "folk":["Cmaj9","Dsus2","Em9","Fadd9","Gadd9","Am9","Bm9","A7sus4"],
  "jazz":["Cmaj9","Dm9","Em9","Fmaj9","G9","Am9","Bm7b5","A7b9"],
  "swing":["Cmaj9","D9","Em9","F#m7b5","Gmaj9","Am9","Bm9","B7b9"],
  "blue":["C9","D9","E9","F9","G9","A9","B9","C#9"],
  "major":["Cmaj7","Dmaj7","Emaj7","Fmaj7","Gmaj7","Amaj7","Bmaj7","Bbmaj7"],
  "minor":["Cm7","Dm7","Em7","Fm7","Gm7","Am7","Bm7","Bbm7"],
  "power":["C7","D7","E7","F7","G7","A7","B7","Bb7"],
  "dom7":["C9","D9","E9","F9","G9","A9","B9","Bb9"],
  "maj7":["Cmaj9","Dmaj9","Emaj9","Fmaj9","Gmaj9","Amaj9","Bmaj9","Bbmaj9"],
  "min7":["Cm9","Dm9","Em9","Fm9","Gm9","Am9","Bm9","Bbm9"],
  "add9":["Cmadd9","Dmadd9","Emadd9","Fmadd9","Gmadd9","Amadd9","Bmadd9","Bbmadd9"],
  "add11":["Cmadd11","Dmadd11","Emadd11","Fmadd11","Gmadd11","Amadd11","Bmadd11","Bbmadd11"],
  "sus":["Csus4","Dsus4","Esus4","Fsus4","Gsus4","Asus4","Bsus4","Bbsus4"],
  "six":["C6/9","D6/9","E6/9","F6/9","G6/9","A6/9","B6/9","Bb6/9"],
  "dim":["Cdim7","Ddim7","Edim7","Fdim7","Gdim7","Adim7","Bdim7","Bbdim7"],
  "altered":["C7#9","D7#9","E7#9","F7#9","G7#9","A7#9","B7#9","Bb7#9"],
  "extended":["C13","D13","E13","F13","G13","A13","B13","Bb13"],
  "minorExt":["Cm13","Dm13","Em13","Fm13","Gm13","Am13","Bm13","Bbm13"],
  "majorExt":["Cmaj13","Dmaj13","Emaj13","Fmaj13","Gmaj13","Amaj13","Bmaj13","Bbmaj13"],
  "aug":["C7#5","D7#5","E7#5","F7#5","G7#5","A7#5","B7#5","Bb7#5"],
  "minorSix":["CmMaj7","DmMaj7","EmMaj7","FmMaj7","GmMaj7","AmMaj7","BmMaj7","BbmMaj7"],
  "halfDim":["C7b5","D7b5","E7b5","F7b5","G7b5","A7b5","B7b5","Bb7b5"],
  "custom":["Cmaj7","Dm7","Em7","Fmaj7","G7","Am7","Bm7","Cm7"]
}
function defaultBank(id){
  const base=CHORD_GROUPS.find(g=>g.id===id)
  return [base.chords,extensions[id]]
}
function bankPages(id,custom){
  return custom[id]||defaultBank(id)
}
function resolveBank(index,shift,custom){
  const base=CHORD_GROUPS[index]
  return {...base,label:shift?base.label+' · X':base.label,chords:bankPages(base.id,custom)[Number(shift)]}
}
const TAU = Math.PI * 2
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v)

/* ============================================================
   声音：采样吉他 + 拨弦合成兜底 + 一点房间混响
   ============================================================ */
function createVoice(report) {
  const bus = new Tone.Gain(0.95)
  const reverb = new Tone.Reverb({ decay: 2.6, preDelay: 0.012, wet: 0.24 })
  const comp = new Tone.Compressor({ threshold: -18, ratio: 3, attack: 0.004, release: 0.2 })
  const eq=new Tone.EQ3(0,0,0)
  bus.chain(eq,comp,reverb)
  const gate=new Tone.Gain(1)
  reverb.chain(gate,Tone.getDestination())
  const active=new Set()
  const V = { active, gate, sampler: null, loading: false, cache: new Map(), bus }
  V.configure=([low,mid,high,wet,hold,level])=>{
    eq.low.rampTo(low,.035);eq.mid.rampTo(mid,.035);eq.high.rampTo(high,.035)
    bus.gain.rampTo(level/100,.035);reverb.wet.rampTo(wet/100,.035)
    V.hold=hold/10
    if(V.sampler)V.sampler.release=Math.min(1.6,V.hold*.55)
  }
  V.load = (attempt=0) => {
    if(V.loading||V.disposed||V.sampler?.loaded)return
    V.loading=true;report('loading')
    const token=V.token={}
    const finish=ok=>{
      if(V.disposed||token!==V.token||!V.loading)return
      clearTimeout(V.timer);V.loading=false
      if(ok){report('ready');return}
      if(!attempt){V.load(1);return}
      report('failed')
    }
    V.timer=setTimeout(()=>finish(!!V.sampler?.loaded),12000)
    try{
      V.sampler?.dispose()
      V.sampler=new Tone.Sampler({urls:GUITAR_URLS,baseUrl:attempt?'https://cdn.jsdelivr.net/gh/nbrosowsky/tonejs-instruments@master/samples/guitar-acoustic/':GUITAR_BASE_URL,release:Math.min(1.6,V.hold*.55),onload:()=>finish(true),onerror:()=>queueMicrotask(()=>finish(false))}).connect(bus)
    }catch{finish(false)}
  }
  V.preview=capo=>{
    const now=Tone.immediate()+.025
    if(V.stopped){gate.gain.rampTo(1,.012);V.stopped=false}
    ;['C3','E3','G3','C4','E4'].forEach((n,i)=>V.play(Tone.Frequency(n).transpose(capo).toNote(),.6,now+i*.15))
  }
  // Karplus-Strong：采样到之前用它，也用来发闷音
  V.ks = (freq, dampSec) => {
    const key = `${Math.round(freq)}-${dampSec}`
    if (V.cache.has(key)) return V.cache.get(key)
    const ctx = Tone.getContext(), sr = ctx.sampleRate, len = Math.floor(sr * Math.min(4.4, dampSec + 0.3))
    const buf = ctx.createBuffer(1, len, sr), d = buf.getChannelData(0)
    const N = Math.max(2, Math.round(sr / freq)), ring = new Float32Array(N)
    let pv = 0; for (let i = 0; i < N; i++) { pv = pv * 0.5 + (Math.random() * 2 - 1) * 0.5; ring[i] = pv }
    const pos = Math.floor(N * 0.18); for (let i = N - 1; i >= pos; i--) ring[i] -= ring[i - pos] * 0.55
    const damp = Math.pow(0.01, 1 / (freq * dampSec)); let idx = 0, peak = 0
    for (let i = 0; i < len; i++) { const c = ring[idx], n = ring[(idx + 1) % N]; ring[idx] = (c * 0.5 + n * 0.5) * damp; d[i] = c; idx = (idx + 1) % N; if (Math.abs(c) > peak) peak = Math.abs(c) }
    for (let i = 0; i < len; i++) d[i] *= (0.7 / (peak || 1)) * (i < 40 ? i / 40 : 1)
    const tb = new Tone.ToneAudioBuffer(buf); if(V.cache.size>=80)V.cache.delete(V.cache.keys().next().value); V.cache.set(key, tb); return tb
  }
  V.play = (note, vel, when) => {
    const t = when ?? Tone.now()
    if (V.sampler && V.sampler.loaded) { try { V.sampler.triggerAttackRelease(note, V.hold, t, vel); return } catch (e) { /* fall through to synthesized note */ } }
    const f = Tone.Frequency(note).toFrequency()
    const src = new Tone.ToneBufferSource(V.ks(f, V.hold*.8)).connect(bus); active.add(src); src.onended = () => {active.delete(src);src.dispose()}; src.start(t, 0, undefined, vel * 0.9)
  }
  V.mute = (openNote, vel, when) => {
    const f = Tone.Frequency(openNote).toFrequency()
    const src = new Tone.ToneBufferSource(V.ks(f, 0.07)).connect(bus); active.add(src); src.onended = () => {active.delete(src);src.dispose()}; src.start(when ?? Tone.now(), 0, undefined, vel * 0.35)
  }
  V.dispose = () => { V.disposed=true;clearTimeout(V.timer);eq.dispose();try { V.sampler && V.sampler.dispose(); gate.dispose(); reverb.dispose(); comp.dispose(); bus.dispose() } catch (e) {} }
  return V
}

/* ============================================================
   组件
   ============================================================ */
// Move the photographed flames in two passes, leaving the player and instrument still.
function LiveFire(){
  const ref=useRef(null)
  useEffect(()=>{
    const canvas=ref.current, ctx=canvas.getContext('2d')
    if(!ctx)return
    const reduced=window.matchMedia('(prefers-reduced-motion: reduce)')
    const img=new Image(), layer=document.createElement('canvas')
    const W=480,H=560
    layer.width=W;layer.height=H
    const buf=layer.getContext('2d')
    if(!buf)return
    let frame=0,last=-100,loaded=false
    const sparks=Array.from({length:24},()=>({
      start:Math.random(), x:12+Math.random()*270,
      drift:Math.random()*95, duration:1.7+Math.random()*3,
      lift:170+Math.random()*350, size:.6+Math.random()*1.6
    }))
    const mask=ctx.createLinearGradient(0,0,0,H)
    mask.addColorStop(0,'transparent');mask.addColorStop(.32,'black')
    const edge=ctx.createLinearGradient(0,0,W,0)
    edge.addColorStop(.27,'black');edge.addColorStop(.45,'#0001');edge.addColorStop(.6,'transparent')
    const {sin,cos}=Math
    function draw(ms){
      frame=requestAnimationFrame(draw)
      if(ms-last<32)return
      last=ms
      const t=ms*.001
      // A column's base stays anchored; its tip rises and falls independently.
      buf.clearRect(0,0,W,H)
      for(let x=0;x<W;x+=3){
        const rise=(37*sin(t*5.1+x*.031)+23*cos(t*8.2-x*.05)+18*sin(t*3.5+x*.009))*Math.max(0,1-x/400)
        buf.drawImage(img,x,img.height-H,3,H,x,-rise,3,H+rise)
      }
      ctx.clearRect(0,0,W,H)
      for(let y=0;y<H;y+=2){
        const dx=(H-y)/H*(25*sin(t*4.8+y*.015)+12*cos(t*7.7+y*.028)+15*sin(t*2.4))
        ctx.drawImage(layer,0,y,W,2,dx,y,W,2)
        if(dx>0)ctx.drawImage(layer,0,y,1,2,0,y,dx+1,2)
      }
      ctx.globalCompositeOperation='destination-in'
      ctx.fillStyle=mask;ctx.fillRect(0,0,W,H)
      ctx.fillStyle=edge;ctx.fillRect(0,0,W,H)
      ctx.globalCompositeOperation='source-over'
      ctx.shadowColor='#ff6200';ctx.shadowBlur=7
      for(const p of sparks){
        const u=(t/p.duration+p.start)%1
        ctx.globalAlpha=.85*sin(Math.PI*u)*( .8+.2*sin(12*t+p.x))
        ctx.fillStyle='#ffbf6b'
        ctx.beginPath()
        ctx.ellipse(p.x+u*p.drift+12*sin(t*3+p.x+u*5),H-24-u*p.lift,p.size*.68,p.size*1.9,.35,0,Math.PI*2)
        ctx.fill()
      }
      ctx.globalAlpha=1;ctx.shadowBlur=0
    }
    function sync(){
      cancelAnimationFrame(frame)
      if(reduced.matches)ctx.clearRect(0,0,W,H)
      else if(loaded&&!document.hidden)frame=requestAnimationFrame(draw)
    }
    img.onload=()=>{loaded=true;sync()}
    img.src='/campfire-dusk.webp'
    reduced.addEventListener('change',sync)
    document.addEventListener('visibilitychange',sync)
    return ()=>{img.onload=null;cancelAnimationFrame(frame);reduced.removeEventListener('change',sync);document.removeEventListener('visibilitychange',sync)}
  },[])
  return <><canvas ref={ref} className="cf-fire" width="480" height="560" aria-hidden="true"/>
    <style>{`
      .cf-fire{position:absolute;bottom:0;left:0;width:28.708%;height:59.51%;pointer-events:none}
      @media(max-aspect-ratio:6/5){.cf-fire{left:7.8%;mix-blend-mode:screen;opacity:.85}}
      @media(max-aspect-ratio:4/5){.cf-fire{left:11.75%;width:23%;height:48%}}
    `}</style></>
}

const bankStorage='cradle.campfire.bankKeys.v1'
const assignable=[...'TYUIOPFGHVBM'].map(k=>'Key'+k)
const codeFor=(map,id)=>Object.keys(map).find(k=>map[k]===id)
function bindBank(map,id,key){
  const result={...map}
  const old=codeFor(map,id)
  if(old)delete result[old]
  if(key)result[key]=id
  return result
}
function readBanks(){
  try{
    const stored=JSON.parse(localStorage.getItem(bankStorage))
    const map=stored&&!Array.isArray(stored)&&typeof stored==='object'?Object.fromEntries(Object.entries(stored).filter(([key])=>!Object.hasOwn(bankNavigation,key))):null
    if(map && !Array.isArray(map) && typeof map==='object' &&
      Object.entries(map).every(([key,id])=>assignable.includes(key)&&CHORD_GROUPS.some(g=>g.id===id)) &&
      new Set(Object.values(map)).size===Object.keys(map).length)return map
  }catch{}
  return bankKeys
}
const customStorage='cradle.campfire.custom.v1'
const editableBankStorage='cradle.campfire.editableBanks.v2'
const roots='C C# Db D D# Eb E F F# Gb G G# Ab A A# Bb B'.split(' ')
const options=roots.map(root=>[root,[...new Set([
  ...chordTypes.map(s=>root+s).filter(name=>voicing(name)),
  ...Object.keys(CHORD_LIB).filter(n=>n.match(/^[A-G][#b]?/)[0]===root)
])]])
const supported=new Set(options.flatMap(([,list])=>list))
function validBank(pages){
  return Array.isArray(pages)&&pages.length===2&&pages.every(page=>Array.isArray(page)&&page.length===8&&new Set(page).size===8&&page.every(c=>supported.has(c)))
}
function readCustom(){
  const result={}
  try{
    const saved=JSON.parse(localStorage.getItem(editableBankStorage))
    if(saved&&typeof saved==='object'&&!Array.isArray(saved)){
      for(const {id} of CHORD_GROUPS)if(validBank(saved[id]))result[id]=saved[id]
    }
  }catch{}
  // Preserve the old custom group when first upgrading to per-group editing.
  if(!result.custom){
    try{
      const old=JSON.parse(localStorage.getItem(customStorage))
      if(validBank(old))result.custom=old
    }catch{}
  }
  return result
}
function assignBankChord(pages,page,i,name){
  const next=pages.map(row=>row.slice())
  const row=next[page],j=row.indexOf(name)
  if(j>=0)row[j]=row[i]
  row[i]=name
  return next
}
function persistBank(custom,id,pages){
  if(!CHORD_GROUPS.some(g=>g.id===id)||!validBank(pages))throw new Error('无效和弦组')
  const next={...custom,[id]:pages}
  localStorage.setItem(editableBankStorage,JSON.stringify(next))
  return next
}
function ChordPicker({page,index,row,choose,back}){
 const current=row[index]
 const [root,pick]=useState(current.match(/^[A-G][#b]?/)[0])
 const chords=options.find(([r])=>r===root)[1]
 return <>
   <header><button onClick={back} aria-label="返回全部方向">‹</button>
    <b>{page?'X 扩展':'主组'} · {labels[index]}　{current}</b>
    <button aria-label="取消更换" onClick={back}>×</button>
   </header>
   <p>根音</p>
   <div className="cf-roots">{roots.map(r=><button key={r} aria-pressed={root===r} onClick={()=>pick(r)}>{r}</button>)}</div>
   <p>选择和弦</p>
   <div className="cf-choices">{chords.map(name=>{
      const taken=row.indexOf(name)
      return <button key={name} aria-pressed={current===name} onClick={()=>choose(name)}>{name}
        {taken>=0&&<small>{taken===index?'当前':'互换 '+labels[taken]}</small>}
      </button>
   })}</div>
 </>
}
function CustomEditor({bankId,value,save,close,initial}){
 const [slot,open]=useState(initial)
 const ref=useRef(null)
 const [draft,set]=useState(value)
 const [error,warn]=useState('')
 const title=CHORD_GROUPS.find(g=>g.id===bankId).label
 useEffect(()=>{
   const el=ref.current
   el.showModal()
   return ()=>el.close()
 },[])
 function assign(page,i,name){
   const next=assignBankChord(draft,page,i,name)
   if(initial)submit(next);else {set(next);open(null)}
 }
 function submit(data){
   try{save(data)}
   catch{warn('保存失败，请检查浏览器存储权限。')}
 }
 const names=['主组','X 扩展']
 return <dialog ref={ref} className="cf-bind cf-custom" aria-label={'编辑 '+title+' 和弦'} onCancel={e=>{e.preventDefault();close()}} onKeyDown={e=>e.stopPropagation()}>
   {slot?<ChordPicker page={slot.page} index={slot.index} row={draft[slot.page]} choose={name=>assign(slot.page,slot.index,name)} back={()=>initial?close():open(null)}/>:<>
   <header>{title} · 编辑和弦<button aria-label="取消编辑" onClick={close}>×</button></header>
   <p>同一组内选到已有和弦时，两个方向自动互换。</p>
   <div style={{display:'grid',gridTemplateColumns:'64px 1fr 1fr',gap:6,alignItems:'center',textAlign:'center',fontSize:14,color:'#ffcf97'}}>
     <span>方向</span><b>主组</b><b>X 扩展</b>
     {labels.map((key,i)=><div key={key} style={{display:'contents'}}>
       <span style={{fontFamily:'monospace',textAlign:'left'}}>{'↑↗→↘↓↙←↖'[i]} {key}</span>
       {draft.map((row,p)=><button key={p} className="cf-slot" data-layer={p} aria-label={names[p]+' '+key+' '+row[i]} onClick={()=>open({page:p,index:i})}>{row[i]} <span>⌄</span></button>)}
     </div>)}
   </div>
   <p role="status">保存在当前浏览器。按 X 切换两组，9 止音。</p>
   <footer><button onClick={()=>{set(defaultBank(bankId));warn('')}}>恢复本组默认</button><button onClick={()=>submit(draft)}>保存并演奏</button></footer>
 </>}
 {error&&<p role="alert">{error}</p>}
 </dialog>
}

function BankEditor({bindings,current,save,close}){
  const ref=useRef(null)
  const [draft,edit]=useState(bindings)
  const [notice,warn]=useState('')
  useEffect(()=>{
    const el=ref.current
    el.showModal()
    return ()=>el.close()
  },[])
  function assign(id,key){
    const prev=CHORD_GROUPS.find(g=>g.id===draft[key])
    warn(prev&&prev.id!==id?key.slice(3)+' 已从「'+prev.label+'」移至「'+CHORD_GROUPS.find(g=>g.id===id).label+'」':'')
    edit(bindBank(draft,id,key))
  }
  return <dialog ref={ref} className="cf-bind" aria-label="换组快捷键" onCancel={e=>{e.preventDefault();close()}} onKeyDown={e=>e.stopPropagation()}>
    <header>换组快捷键<button onClick={close} aria-label="取消设置">×</button></header>
    <p>Q 上一组 · E 下一组 · Z 第一组 · C 最后一组。四键固定，其余字母可绑定指定组。</p>
    <section>{CHORD_GROUPS.map(g=><label key={g.id} data-current={g.id===current}>
      {g.label}
      <select aria-label={g.label+' 快捷键'} value={codeFor(draft,g.id)||''} onChange={e=>assign(g.id,e.target.value)}>
        <option value="">无</option>
        {assignable.map(k=>{
          const other=CHORD_GROUPS.find(v=>v.id===draft[k]&&v.id!==g.id)
          return <option key={k} value={k}>{k.slice(3)}{other?' · '+other.label:''}</option>
        })}
      </select>
    </label>)}</section>
    <p role="status">{notice||'仅保存在当前浏览器，演奏键已预留。'}</p>
    <footer><button onClick={()=>{edit(bankKeys);warn('保存后清除额外绑定；Q/E/Z/C 固定导航不变。')}}>恢复默认</button>
      <button onClick={()=>{try{localStorage.setItem(bankStorage,JSON.stringify(draft));save(draft);close()}catch{warn('浏览器无法保存，请允许本站使用本地存储。')}}}>保存键位</button></footer>
  </dialog>
}


// Generic right-hand practice patterns. Each digit is the actual Campfire numpad
// action, not a conventional guitar string number. A dot is one silent subdivision.
const loopProfiles={
 folk:{bpm:80,patterns:[
  {id:'finger',name:'经典分解',code:'02435343',meter:'4/4'},
  {id:'mix',name:'扫拨混合',code:'64231323',meter:'4/4'},
  {id:'strum',name:'民谣扫弦',code:'6.67.767',meter:'4/4'}
 ]},
 ballad:{bpm:72,patterns:[
  {id:'soft',name:'抒情分解',code:'03432343',meter:'4/4'},
  {id:'six',name:'六八摇曳',code:'023432',meter:'6/8'},
  {id:'waltz',name:'三拍圆舞',code:'0.6.6.',meter:'3/4'}
 ]},
 jazz:{bpm:88,patterns:[
  {id:'bass',name:'低音与和弦',code:'0.6.0.6.',meter:'4/4'},
  {id:'swing',name:'摇摆分解',code:'03430343',meter:'4/4',swing:true},
  {id:'sync',name:'爵士切分',code:'6..7.6.7',meter:'4/4',swing:true}
 ]},
 blues:{bpm:92,patterns:[
  {id:'shuffle',name:'Shuffle',code:'06070607',meter:'4/4',swing:true},
  {id:'stop',name:'布鲁斯断奏',code:'00690069',meter:'4/4',swing:true},
  {id:'drive',name:'蓝调扫弦',code:'6.67.767',meter:'4/4'}
 ]},
 rock:{bpm:104,patterns:[
  {id:'eighth',name:'八分下扫',code:'66666666',meter:'4/4'},
  {id:'chop',name:'断奏重拍',code:'66966696',meter:'4/4'},
  {id:'pulse',name:'低音交替',code:'06060607',meter:'4/4'}
 ]},
 color:{bpm:76,patterns:[
  {id:'color',name:'色彩分解',code:'03453435',meter:'4/4'},
  {id:'split',name:'低音扫拨',code:'0.6.0.7.',meter:'4/4'},
  {id:'flow',name:'六八流动',code:'034543',meter:'6/8'}
 ]}
}
const loopProfileGroups={
 folk:['live','C','G','D','A','E','F','major','custom'],
 ballad:['minorA','minorC','minor','min7','minorExt','folk','add9','add11','sus'],
 jazz:['jazz','swing','maj7','six','majorExt','minorSix','halfDim'],
 blues:['blue','dom7'],
 rock:['power'],
 color:['dim','altered','extended','aug']
}
function loopProfileFor(id){
 return loopProfiles[Object.keys(loopProfileGroups).find(k=>loopProfileGroups[k].includes(id))||'folk']
}
// Keep the rhythm intact even for a custom chord with muted strings. 0 is the
// automatic bass; if another digit points at a muted string, use the nearest
// valid string and display that same number to the player.
function loopAction(action,notes){
 if(!/^[1-5]$/.test(action)||!notes?.some(Boolean))return action
 const index=Number(action)
 const dropD=notes[0]==null&&notes[1]==null&&notes[2]==='D3'
 if(notes[index]||(index===1&&dropD))return action
 const valid=notes.map((note,i)=>note?i:null).filter(i=>i!==null)
 return String(valid.reduce((best,i)=>Math.abs(i-index)<Math.abs(best-index)?i:best,valid[0]))
}
function loopSequence(pattern,notes){
 return [...pattern.code].map(action=>loopAction(action,notes)).join('')
}
function loopStepMs(pattern,bpm,index){
 const beat=60000/bpm
 if(pattern.meter==='6/8')return beat/3
 if(pattern.swing)return beat*(index%2?1/3:2/3)
 return beat/2
}
function RhythmLoops({groupId,chord,ensureAudio,perform,stopRef}){
 const profile=loopProfileFor(groupId)
 const [bpm,setBpm]=useState(profile.bpm)
 const tempo=useRef(profile.bpm)
 const [active,setActive]=useState(null),[step,setStep]=useState(-1),[error,setError]=useState('')
 const run=useRef({token:0,timer:null,pattern:null})
 const player=useRef(perform)
 useEffect(()=>{player.current=perform},[perform])
 const cancel=useCallback(()=>{
  run.current.token++
  clearTimeout(run.current.timer)
  run.current.timer=null
  run.current.pattern=null
 },[])
 const stop=useCallback(()=>{
  cancel()
  setActive(null)
  setStep(-1)
 },[cancel])
 useEffect(()=>{
  stopRef.current=stop
  const hidden=()=>{if(document.hidden)stop()}
  document.addEventListener('visibilitychange',hidden)
  return ()=>{
   document.removeEventListener('visibilitychange',hidden)
   if(stopRef.current===stop)stopRef.current=null
   cancel()
  }
 },[stopRef,stop,cancel])
 async function toggle(pattern){
  if(run.current.pattern===pattern.id){stop();return}
  cancel()
  const token=run.current.token
  run.current.pattern=pattern.id
  setActive(pattern.id);setStep(-1);setError('')
  try{
   const audio=await ensureAudio()
   if(run.current.token!==token)return
   if(!audio)throw new Error('audio')
   let index=0,next=performance.now()
   const tick=()=>{
    if(run.current.token!==token)return
    player.current(pattern,index)
    setStep(index)
    const interval=loopStepMs(pattern,tempo.current,index)
    index=(index+1)%pattern.code.length
    next+=interval
    if(next<performance.now())next=performance.now()+interval
    run.current.timer=setTimeout(tick,Math.max(0,next-performance.now()))
   }
   tick()
  }catch{
   if(run.current.token===token){stop();setError('无法启音，请再试一次')}
  }
 }
 const notes=(CHORD_LIB[chord]||voicing(chord))?.notes
 return <aside className="cf-loop-panel" aria-label="推荐循环指法">
  <header><b>右手循环</b><span>{bpm} BPM</span></header>
  <input aria-label="循环指法速度 BPM" type="range" min="48" max="160" step="2" value={bpm} onChange={e=>{tempo.current=+e.target.value;setBpm(+e.target.value)}}/>
  <div className="cf-loop-list">{profile.patterns.map(pattern=>{
   const code=loopSequence(pattern,notes),playing=active===pattern.id
   return <button key={pattern.id} type="button" className="cf-loop-row" aria-pressed={playing} aria-label={(playing?'停止循环 ':'循环试听 ')+pattern.name+' '+code} onClick={e=>{e.currentTarget.blur();toggle(pattern)}}>
    <span className="cf-loop-name">{pattern.name}<small>{pattern.meter}{pattern.swing?' 摇摆':''}</small><i aria-hidden="true">{playing?'■':'▶'}</i></span>
    <span className="cf-loop-digits" aria-label={code}>{[...code].map((digit,i)=><span key={i} data-beat={playing&&step===i}>{digit==='.'?'·':digit}</span>)}</span>
   </button>
  })}</div>
  <p>0 低音 · 1至5 五至一弦<br/>6↓ 7↑ 9 止音 · 为休止<br/>点选循环，左手可换和弦</p>
  {error&&<small role="alert">{error}</small>}
  <style>{`
   .cf-loop-panel{position:absolute;right:calc(100% + 12px);top:0;width:clamp(154px,17vw,208px);box-sizing:border-box;padding:9px 10px;background:linear-gradient(145deg,#101f2173,#241b1466);backdrop-filter:blur(3px);-webkit-backdrop-filter:blur(3px);border:1px solid #ffe0ad30;border-radius:13px;color:#fff0d7;z-index:1;box-shadow:0 5px 16px #0002;text-shadow:0 1px 4px #000b}
   .cf-loop-panel header{display:flex;justify-content:space-between;align-items:center;gap:4px;font-size:12px;letter-spacing:.2px;color:#f6dbb4}
   .cf-loop-panel header b{font-size:13px;color:#fff1d4}.cf-loop-panel header span{font:11px monospace;white-space:nowrap}
   .cf-loop-panel input{display:block;width:100%;margin:4px 0 7px;accent-color:#eeb67d;height:14px;cursor:pointer}
   .cf-loop-list{display:grid;gap:5px}
   .cf-room .cf-loop-panel .cf-loop-row{display:block;text-align:left;padding:5px 6px;min-height:0;min-width:0;width:100%;font-size:12px;line-height:1.35;color:#fff1d7;background:#0b141321;border:1px solid #e4c08a22;border-radius:7px}
   .cf-room .cf-loop-panel .cf-loop-row:hover,.cf-room .cf-loop-panel .cf-loop-row[aria-pressed=true]{background:#edab6422;border-color:#ffc480;color:#ffdcad}
   .cf-loop-name{display:flex;align-items:center;gap:4px;font-weight:600;white-space:nowrap}
   .cf-loop-name small{font:10px monospace;color:#e4bf96;margin-left:auto}.cf-loop-name i{font-size:9px;font-style:normal;color:#ffc275}
   .cf-loop-digits{display:flex;gap:2px;justify-content:space-between;font:600 clamp(16px,1.4vw,21px) monospace;letter-spacing:.1px;line-height:1.3;margin-top:3px}
   .cf-loop-digits span{flex:1;text-align:center;border-radius:3px}.cf-loop-digits span[data-beat=true]{background:#ffcd89;color:#24190d;text-shadow:none}
   .cf-loop-panel p{font:10px/1.5 system-ui,sans-serif;color:#dcc6a9;margin:7px 0 0}
   @media(max-width:700px),(max-aspect-ratio:4/5){.cf-loop-panel{right:calc(100% + 6px);width:min(44vw,174px);padding:6px}.cf-loop-panel header b{font-size:12px}.cf-loop-panel header span,.cf-loop-name small{font-size:9px}.cf-loop-panel .cf-loop-row{padding:4px!important}.cf-loop-name{font-size:11px}.cf-loop-digits{font-size:16px}.cf-loop-panel p{font-size:9px}}
   @media(max-height:540px) and (orientation:landscape){.cf-loop-panel{right:calc(100% + 155px);width:155px;top:0;padding:5px}.cf-loop-panel .cf-loop-row{padding:3px 5px}.cf-loop-digits{font-size:14px}.cf-loop-panel p{font-size:9px;margin-top:4px}}
  `}</style>
 </aside>
}

const rightCodes=['Space','KeyJ','KeyK','KeyL','Semicolon','Quote']
const rightLabels=['␣','J','K','L',';',"'"]
function Picking({guide,song,chord,glow}){
 const {cols,at,held,bar,c}=guide
 const ink=glow?.ok===false?'#ff8277':glow?.ok?'#71e3a0':'#ffd396'
 return <aside className="cf-grip" style={{display:'block',borderColor:ink}} aria-label={'右手拨弦 · '+bar+' 小节'}>
   <header style={{display:'flex',justifyContent:'space-between',fontSize:13,color:'#ffe3b9'}}>
    <b>{bar} · {c}　{labels[song.keys.indexOf(c)%8]}</b>
    <span style={{color:ink}}>{chord===c?'右手拨弦':'请换到 '+c}</span>
   </header>
   <svg role="img" aria-label={'弦序 '+cols.map(col=>col.map(n=>(6-n.key)+'弦，小键盘'+n.key+'键').join('+')).join(' ')} viewBox="0 0 238 184" style={{width:'100%',maxHeight:'27dvh'}}>
    {Array.from({length:6},(_,j)=><g key={j}>
      <text x="5" y={19+j*12} fontSize="11" fill="#fce1b8">{j+1}</text>
      <path d={'M22 '+(15+j*12)+'H236'} stroke="#ffdeb0" strokeOpacity=".48" strokeWidth={.6+j*.15}/>
    </g>)}
    <text x="3" y="97" fontSize="12" fill="#fff3d8">弦</text>
    <text x="3" y="117" fontSize="12" fill="#ffd396">数</text>
    <text x="3" y="137" fontSize="12" fill="#fff3d8">键</text>
    <text x="3" y="157" fontSize="12" fill="#fff3d8">指</text>
    <text x="2" y="177" fontSize="9" fill="#fff3d8">小键盘</text>
    {cols.map((col,i)=><g key={i} transform={'translate('+(22+210*(i+.5)/cols.length)+' 0)'} textAnchor="middle" fontFamily="monospace">
      {i===at&&<rect y="3" x="-15" width="30" height="139" rx="7" fill={ink} fillOpacity=".18" stroke={ink}/>}
      {col.map(({key,fret})=><text key={key} y={20+(5-key)*12} fontSize="17" fontWeight="bold" fill={i<at||i===at&&held.includes(key)?'#71e3a0':i===at?ink:'#fff8ec'} stroke="#191814" strokeWidth="2" paintOrder="stroke">{fret??'×'}</text>)}
      <text y="97" fontSize={col.length>1?13:16} fill="#fff3d8">{col.map(n=>6-n.key).join('+')}</text>
      <text y="117" fontWeight="bold" fontSize={col.length>1?13:17} fill="#ffd396">{col.map(n=>n.key).join('+')}</text>
      <text y="137" fontSize={col.length>1?13:17} fontWeight="bold" fill="#fff3d8">{col.map(n=>rightLabels[n.key]).join('+')}</text>
      <text y="157" fontSize={col.length>1?13:17} fontWeight="bold" fill="#ffe0a8">{col.map(n=>n.key<=2?'P':n.key===3?'i':n.key===4?'m':'a').join('+')}</text>
      <text y="177" fontSize={col.length>1?13:17} fontWeight="bold" fill="#ffe0a8">{col.map(n=>String(n.key)).join('+')}</text>
    </g>)}
   </svg>
 </aside>
}

function ChordGrip({name,shape,shortcut,glow}){
  const frets=[...shape].map(f=>f==='x'?-1:Number(f))
  const start=Math.max(1,Math.max(...frets)-3)
  const ink=glow?.ok===true?'#71e3a0':glow?.ok===false?'#ff8277':undefined
  return <aside style={{borderColor:ink}} className="cf-grip" aria-label={name+' 指法 '+shape}>
    <div><strong style={{color:ink}}>{name}</strong><small>{shortcut||'谱面'}</small></div>
    <svg viewBox="0 0 126 108" role="img" aria-label="左起六弦至一弦，圆圈为空弦，叉号不弹">
      {[0,1,2,3,4].map(i=><path key={i} d={'M23 '+(21+i*20)+'h90'} stroke="#eac799" strokeWidth={i===0&&start===1?3:1} opacity={i===0?1:.6}/>)}
      <text x="10" y="35" textAnchor="middle" fill="#ffdaa3" fontSize="13">{start}</text>
      {frets.map((f,i)=><g transform={'translate('+(23+i*18)+' 0)'} key={i}>
        <path d="M0 21v80" stroke={glow?.strings.includes(i)?ink||'#fff2c9':'#ffe5bd'} strokeWidth={glow?.strings.includes(i)?4:1.6-i*.15} opacity=".92"/>
        <text x="0" y="14" textAnchor="middle" fill={f<0?'#de9982':'#fff1da'} fontSize="14">{f<0?'×':f===0?'○':f}</text>
        {f>0&&<circle cy={31+(f-start)*20} r="6.7" fill="#ffbc73" stroke="#fff0d0"/>}
      </g>)}
    </svg>
  </aside>
}

export default function CampfireGuitar({ mix,capo,setReady,song,size,scale,api, listener, onBank, practice, onChordPlayed, melody, controls, showFingering = false, disabled = false }) {

  const hand = useRef(null)
  const padRef = useRef(null)
  const canvasRef = useRef(null)
  const voiceRef = useRef(null)
  const strings = useRef(Array.from({ length: 6 }, () => ({ t0: -10, amp: 0 })))
  const sparks = useRef([])
  const strokeRef = useRef({ hits: [], lastRecord: 0 })
  const pointers = useRef(new Map())
  const chordRef = useRef('C')
  const loopStop=useRef(null)
  const geo = useRef({ w: 0, h: 0, ys: [] })

  const [bindings,saveBindings]=useState(bankKeys)
  const [custom,setCustom]=useState({})
  const customRef=useRef({})
  const bank=useCallback((index,extended)=>resolveBank(index,extended,customRef.current),[custom])
  const [editing,editKeys]=useState(false)
  useEffect(()=>saveBindings(readBanks()),[])
  const [groupIdx, setGroupIdx] = useState(0)
  const [chord, renderChord] = useState('C')
  const setChord=useCallback(name=>{
    if(!name)return
    if(!CHORD_LIB[name]) {
      const shape=voicing(name)
      if(!shape)return
      CHORD_LIB[name]=shape
    }
    listener.current?.('L',name)
    chordRef.current=name
    renderChord(name)
  },[])
  useEffect(()=>{controls.current=setChord;return ()=>{controls.current=null}},[controls,setChord])
  const sound=useRef({mix,capo})
  useEffect(()=>{sound.current={mix,capo};voiceRef.current?.configure(mix)},[mix,capo])
  const [pad, setPad] = useState(null)
  const [horizontal,setHorizontal]=useState(false)

  const [locked,lock]=useState(false)
  const [help,showHelp]=useState(false)
  const [shift,setShift]=useState(false)
  const [page,turn]=useState(0)
  const songRef=useRef(null)
  const group=song?{label:song.title,chords:song.keys.slice(page*8,page*8+8)}:bank(groupIdx,shift)
  const flip=useCallback((delta=1)=>{
    const active=songRef.current
    if(!active)return
    const n=Math.ceil(active.keys.length/8)
    active.page=(active.page+delta+n)%n
    turn(active.page)
  },[])
  useEffect(()=>{
    if(!song)return
    const previous=chordRef.current
    const state=keys.current
    clearTimeout(state.release);state.held.clear();state.shifts.clear()
    const p=Math.floor(song.keys.indexOf(song.first)/8)
    songRef.current={...song,page:Math.max(0,p)}
    turn(songRef.current.page)
    setChord(song.first)
    return ()=>{
      songRef.current=null;state.held.clear()
      state.shift=state.locked;setShift(state.locked)
      setChord(previous)
    }
  },[song,setChord])
  useEffect(()=>{onBank(bank(groupIdx,shift))},[onBank,groupIdx,shift,bank])
  const keys=useRef({index:0,shift:false,held:new Set(),shifts:new Set(),locked:false,release:null})
  useEffect(()=>{
    const saved=readCustom()
    const state=keys.current
    const previous=resolveBank(state.index,state.shift,customRef.current).chords
    const slot=previous.indexOf(chordRef.current)
    customRef.current=saved
    setCustom(saved)
    // Restore the selected position as well as the wheel when stored settings load.
    if(!songRef.current&&slot>=0){
      const chord=resolveBank(state.index,state.shift,saved).chords[slot]
      if(chord!==chordRef.current)setChord(chord)
    }
  },[setChord])
  const selectBank=useCallback((index,extended)=>{
    const state=keys.current
    const old=bank(state.index,state.shift)
    const position=old.chords.indexOf(chordRef.current)
    const same=state.index===index
    state.index=index
    state.shift=extended
    setGroupIdx(index)
    setShift(extended)
    if(!same||position>=0)setChord(bank(index,extended).chords[same?position:0])
  },[setChord,bank])


  const toggleExtension=useCallback(()=>{
    const state=keys.current
    clearTimeout(state.release)
    state.locked=!state.locked
    lock(state.locked)
    selectBank(state.index,state.locked||state.shifts.size>0)
  },[selectBank])

  const ensureAudio = useCallback(async () => {
    if (voiceRef.current && Tone.getContext().state==='running') return voiceRef.current
    try { await Tone.start() } catch (e) { return null }
    if (voiceRef.current) return voiceRef.current
    const v=createVoice(setReady);voiceRef.current=v;v.configure(sound.current.mix);v.load()
    return v
  }, [])
  useEffect(() => () => { voiceRef.current && voiceRef.current.dispose(); voiceRef.current = null }, [])

  // 每响一根弦都告诉外面在弹哪个和弦（外面负责去重）；一次快速划过四根以上的弦，琴弦上溅起火星
  const noteHit = useCallback((s, vel) => {
    const now = performance.now(), st = strokeRef.current
    st.hits = st.hits.filter(h => now - h < 320); st.hits.push(now)
    if (!practice&&onChordPlayed) onChordPlayed(chordRef.current,sound.current.capo)
    if (st.hits.length >= 4 && vel > 0.7) {
      const g = geo.current
      for (let k = 0; k < 5; k++) sparks.current.push({ x: g.w * (0.3 + Math.random() * 0.5), y: g.ys[s] ?? g.h / 2, vx: (Math.random() - 0.5) * 30, vy: -40 - Math.random() * 60, life: 1 })
      if (sparks.current.length > 80) sparks.current.splice(0, sparks.current.length - 80)
    }
  }, [practice,onChordPlayed])

  // 拨响第 s 根弦（0 = 最低的 E 弦）
  const pluck = useCallback((s, vel = 0.6, delay = 0, override) => {
    const v = voiceRef.current
    const c = CHORD_LIB[chordRef.current]; if (!c) return
    const shape=songRef.current?.shapes?.[chordRef.current]
    const fret=shape?.[s]
    const tabNote=fret==='x'?null:fret?noteName(tuning[s]+Number(fret)):c.notes[s]
    const scoreFret=override===undefined?listener.current?.note?.(chordRef.current,s):null
    const note = melody.current?.s===s ? melody.current.pitch : (override ?? (scoreFret!=null?noteName(tuning[s]+scoreFret):tabNote))
    strings.current[s] = { t0: performance.now() / 1000 + delay, amp: note ? 0.6 + vel * 0.8 : 0.25 }
    if(hand.current && !window.matchMedia('(prefers-reduced-motion: reduce)').matches){
      const node=hand.current
      node.getAnimations().forEach(a=>a.cancel())
      node.animate([{transform:getComputedStyle(node).transform},{transform:'rotate('+((s-2.5)*vel*2.4)+'deg)'},{transform:'rotate(0deg)'}],{duration:270,delay:delay*1000,easing:'ease-out'})
    }
    if (v) { const when = Tone.immediate() + .012 + delay;
      if(v.stopped){v.gate.gain.rampTo(1,.012,Tone.immediate());v.stopped=false} if (note) v.play(sound.current.capo?Tone.Frequency(note).transpose(sound.current.capo).toNote():note, vel, when); else v.mute(OPEN[s], vel, when) }
    if (note && melody.current?.s!==s) noteHit(s, vel)
  }, [noteHit])

  const [guide,setGuide]=useState(null)
  const [glow,setGlow]=useState(null)
  const dim=useRef(),swipe=useRef(null)
  const light=useCallback((strings,ok)=>{
    clearTimeout(dim.current)
    setGlow({strings,ok})
    dim.current=setTimeout(()=>setGlow(null),400)
  },[])
  useEffect(()=>()=>{clearTimeout(dim.current);clearTimeout(swipe.current?.timer)},[])
  const played=useCallback((action,strings)=>{
    const name=chordRef.current
    light(strings)
    listener.current?.(action,name,strings,CHORD_LIB[name].notes.findIndex(Boolean))
  },[light,listener])
  // Combine a continuous stroke into one practice action, without delaying sound.
  const touchString=useCallback(s=>{
    const fn=listener.current
    if(!fn?.freePlay){light([s]);return}
    const name=chordRef.current
    let batch=swipe.current
    if(batch && (batch.fn!==fn||batch.name!==name||batch.last===s||
        (batch.first!==batch.last&&(s-batch.last)*(batch.last-batch.first)<0))){
      batch.finish()
      batch=null
    }
    if(!batch){
      batch={fn,name,first:s,last:s,hits:[]}
      swipe.current=batch
      batch.finish=()=>{
        clearTimeout(batch.timer)
        swipe.current=null
        if(listener.current!==fn)return
        const bass=CHORD_LIB[name].notes.findIndex(Boolean)
        const action=batch.first===batch.last?String(batch.first):batch.first<batch.last?'6':'7'
        fn(action,name,batch.hits,bass)
      }
    }
    batch.hits.push(s);batch.last=s
    clearTimeout(batch.timer)
    batch.timer=setTimeout(batch.finish,65)
  },[listener,light])
  // 键盘或手柄的一次扫弦
  const strum = useCallback(async (dir = 'down', vel = 0.78) => {

    const shape=CHORD_LIB[chordRef.current]
    // 上扫只轻触高音区，下扫从最低有效音开始。
    const order=(/^[A-G][#b]?5$/.test(chordRef.current) && dir==='up'?[5,4,3,2,1,0]:dir==='down'?[0,1,2,3,4,5]:[5,4,3,2]).filter(s=>shape.notes[s])
    played(dir==='up'?'7':'6',order)
    const strength=dir==='up'?vel*.72:vel
    if(!voiceRef.current||Tone.getContext().state!=='running')await ensureAudio()
    order.forEach((s,i)=>pluck(s,clamp(strength*(1-i*.045),.2,1),i*(dir==='up'?.012:.016)))
  }, [ensureAudio, pluck])

  const silence=useCallback(()=>{
    played('9',[])
    const v=voiceRef.current
    if(v){
      v.stopped=true
      v.active.forEach(src=>src.stop(Tone.immediate()+.02))
      if(v.sampler?.loaded)v.sampler.releaseAll()
      v.gate.gain.rampTo(0,.014,Tone.immediate())
    }
    strings.current.forEach(s=>s.amp=0)
  },[])
  const single=useCallback((i,fixed=false)=>{
    const notes=CHORD_LIB[chordRef.current].notes
    const dropD=notes[0]==null&&notes[1]==null&&notes[2]==='D3'
    const exact=songRef.current?.tab
    const s=fixed||exact||dropD?i:stringIndex(i,notes,melody.current?.s)
    const f=listener.current?.note?.(chordRef.current,s)
    const digit=songRef.current?.shapes?.[chordRef.current]?.[s]
    const pitch=exact?(f!=null?noteName(tuning[s]+f):digit==='x'?null:digit?noteName(tuning[s]+Number(digit)):notes[s]):!fixed&&dropD?['D2','A2'][i]:undefined
    played(String(i),[s])
    if(voiceRef.current&&Tone.getContext().state==='running')pluck(s,.74,0,pitch)
    else ensureAudio().then(()=>pluck(s,.74,0,pitch))
  },[pluck,melody])
  const loopPerform=useCallback((pattern,index)=>{
    const action=loopAction(pattern.code[index],CHORD_LIB[chordRef.current]?.notes)
    if(action==='.')return
    if(action==='9')silence()
    else if(action==='6'||action==='7')strum(action==='6'?'down':'up')
    else single(Number(action))
  },[single,strum,silence])
  useEffect(()=>{
    api.current={
      guide:setGuide,light,
      chooseFree(name,keepBank){
        if(!keepBank){
          const state=keys.current
          clearTimeout(state.release)
          state.shifts.clear();state.held.clear()
          state.locked=!bank(0,false).chords.includes(name)&&bank(0,true).chords.includes(name)
          lock(state.locked)
          selectBank(0,state.locked)
        }
        setChord(name)
      },
      audio:ensureAudio,
      // Pure audition: do not change the selected chord, record a note, or invoke the grading listener.
      async audition(name,pattern=null,fret=null){
        const shape=CHORD_LIB[name]||voicing(name)
        if(!shape)return false
        const v=await ensureAudio()
        if(!v)return false
        if(v.stopped){v.gate.gain.rampTo(1,.012,Tone.immediate());v.stopped=false}
        const shift=fret==null?sound.current.capo:Math.max(0,Math.min(12,fret))
        const valid=shape.notes.map((n,i)=>n?i:null).filter(i=>i!==null)
        const order=Array.isArray(pattern)?pattern.filter(i=>valid.includes(i)):valid
        const now=Tone.immediate()+.025,spacing=Array.isArray(pattern)?.28:.032
        order.forEach((i,j)=>v.play(shift?Tone.Frequency(shape.notes[i]).transpose(shift).toNote():shape.notes[i],j===0?.78:.60,now+j*spacing))
        light(valid)
        return order.length>0
      },
      playStrings(name,strings){
        setChord(name)
        strings.forEach(key=>single(Number(key),true))
      },
      async prepare(name,keepBank){
        if(keepBank){setChord(name);return !!(await ensureAudio())}
        keys.current.held.clear()
        keys.current.shifts.clear()
        clearTimeout(keys.current.release)
        keys.current.locked=false;lock(false)
        selectBank(0,false)
        setChord(name)
        return !!(await ensureAudio())
      },
      click(accent){
        const ctx=Tone.getContext().rawContext
        const tone=ctx.createOscillator(),gain=ctx.createGain(),t=ctx.currentTime
        tone.frequency.value=accent?1250:820
        gain.gain.setValueAtTime(accent ? .14 : .075,t)
        gain.gain.exponentialRampToValueAtTime(.0001,t+.047)
        tone.connect(gain);gain.connect(ctx.destination);tone.start(t);tone.stop(t+.05)
      },
      play({chord,action},keepBank){
        if(action==='.')return
        const extended=!bank(0,false).chords.includes(chord)&&bank(0,true).chords.includes(chord)
        if(!keepBank&&keys.current.shift!==extended)selectBank(0,extended)
        setChord(chord)
        if(action==='9')silence()
        else if(action==='7')strum('up')
        else if(action==='6'||action==='L')strum('down')
        else single(+action)
      },
      reset(){
        keys.current.shifts.clear()
        clearTimeout(keys.current.release)
        keys.current.locked=false;lock(false)
        keys.current.held.clear()
        selectBank(0,false)
      }
    }
  },[ensureAudio,selectBank,setChord,single,strum,silence,light,bank])

  const navigateBank=useCallback(action=>{
    const active=songRef.current
    if(active){
      active.page=bankDestination(active.page,Math.ceil(active.keys.length/8),action)
      turn(active.page)
      return
    }
    const state=keys.current
    selectBank(bankDestination(state.index,CHORD_GROUPS.length,action),state.shift)
  },[selectBank])
  const changeGroup=useCallback(d=>navigateBank(d<0?'prev':'next'),[navigateBank])

  /* ---------- 琴弦区：尺寸与绘制 ---------- */
  useEffect(() => {
    const el = padRef.current, cv = canvasRef.current; if (!el || !cv) return
    const ctx = cv.getContext('2d')
    const resize = () => {
      const r = el.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2)
      cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      const top = r.height * 0.32, bot = r.height * 0.68, gap = (bot - top) / 5
      geo.current = { w: r.width, h: r.height, ys: Array.from({ length: 6 }, (_, s) => top + s * gap), gap }
    }
    resize()
    const ro = new ResizeObserver(resize); ro.observe(el)
    let raf = 0, last = performance.now()
    const GAUGE = [2.6, 2.2, 1.8, 1.4, 1.1, 0.9]
    const frame = now => {
      raf = requestAnimationFrame(frame)
      const dt = clamp((now - last) / 1000, 0, 0.05); last = now
      const { w, h, ys } = geo.current, t = now / 1000
      ctx.clearRect(0, 0, w, h)
      const c = CHORD_LIB[chordRef.current]
      for (let s = 0; s < 6; s++) {
        const st = strings.current[s], age = t - st.t0
        const a = age >= 0 ? st.amp * Math.exp(-age * 2.4) * 8 : 0
        const y = ys[s], x0 = w * .34, x1 = w * .97, wound = s < 3
        const muted = c && !c.notes[s]
        if(a < .18) continue
        ctx.lineCap = 'round'
        if (a > 0.3) { ctx.shadowColor = 'rgba(255,170,80,.75)'; ctx.shadowBlur = 6 + a * 2 } else ctx.shadowBlur = 0
        ctx.strokeStyle = muted ? 'rgba(200,160,110,.35)' : wound ? `rgba(214,168,108,${0.75 + Math.min(0.25, a / 8)})` : `rgba(246,226,186,${0.8 + Math.min(0.2, a / 8)})`
        ctx.lineWidth = GAUGE[s]
        ctx.beginPath()
        for (let i = 0; i <= 48; i++) {
          const u = i / 48, x = x0 + (x1 - x0) * u
          const dy = a * Math.sin(Math.PI * u) * Math.sin(age * (70 + s * 9)) + a * 0.35 * Math.sin(2 * Math.PI * u) * Math.sin(age * (140 + s * 17))
          i ? ctx.lineTo(x, y + dy) : ctx.moveTo(x, y + dy)
        }
        ctx.stroke(); ctx.shadowBlur = 0
        if (wound && a < 0.3) { ctx.strokeStyle = 'rgba(90,60,30,.35)'; ctx.lineWidth = 0.6; ctx.setLineDash([1, 2]); ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke(); ctx.setLineDash([]) }

      }
      for (const p of sparks.current) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 20 * dt; p.life -= dt * 0.9; ctx.fillStyle = `rgba(255,${150 + p.life * 80 | 0},70,${Math.max(0, p.life)})`; ctx.fillRect(p.x, p.y, 1.8, 1.8) }
      sparks.current = sparks.current.filter(p => p.life > 0)
    }
    raf = requestAnimationFrame(frame)
    return () => { cancelAnimationFrame(raf); ro.disconnect() }
  }, [])

  /* ---------- 琴弦区：手指划过 ---------- */
  const localY = e => { const r = padRef.current.getBoundingClientRect(); return e.clientY - r.top + (e.clientX - r.left - r.width / 2) * .1 }
  const crossStrings = useCallback((y0, y1, dtMs) => {
    const { ys, gap } = geo.current
    const dy = y1 - y0; if (!dy) return
    const speed = Math.abs(dy) / Math.max(1, dtMs)
    const vel = clamp(0.3 + speed * 0.32 + (Math.abs(dy) > gap * 2 ? 0.1 : 0), 0.28, 1)
    const hit = []
    for (let s = 0; s < 6; s++) { const y = ys[s]; if ((y - y0) * (y - y1) < 0 || y === y1) hit.push({ s, f: (y - y0) / dy }) }
    hit.sort((a, b) => a.f - b.f)
    hit.forEach(h=>touchString(h.s))
    hit.forEach(h => pluck(h.s, vel * (0.92 + Math.random() * 0.1), (h.f * Math.min(dtMs,60)) / 1000 * 0.5))
  }, [pluck])

  const onPadDown = useCallback(async e => {
    if (disabled) return
    e.preventDefault()
    padRef.current.setPointerCapture(e.pointerId)
    const y = horizontal ? (e.clientX-padRef.current.getBoundingClientRect().left)/geo.current.w*geo.current.h : localY(e)
    pointers.current.set(e.pointerId, { y, t: performance.now() })
    await ensureAudio()
    const { ys, gap } = geo.current
    let best = -1, bd = 1e9; ys.forEach((sy, s) => { const d = Math.abs(sy - y); if (d < bd) { bd = d; best = s } })
    if (bd < gap * 0.5) {touchString(best);pluck(best, 0.62)}
  }, [horizontal,disabled, ensureAudio, pluck])
  const onPadMove = useCallback(e => {
    const p = pointers.current.get(e.pointerId); if (!p) return
    const y = horizontal ? (e.clientX-padRef.current.getBoundingClientRect().left)/geo.current.w*geo.current.h : localY(e), now = performance.now()
    crossStrings(p.y, y, now - p.t)
    p.y = y; p.t = now
  }, [horizontal,crossStrings])
  const onPadUp = useCallback(e => { pointers.current.delete(e.pointerId) }, [])

  /* ---------- 和弦轮 ---------- */
  const wheelRef = useRef(null)
  const wheelDrag = useRef(false)
  const pickFromPoint = useCallback((cx, cy) => {
    const r = wheelRef.current.getBoundingClientRect()
    const x = cx - r.left - r.width / 2, y = cy - r.top - r.height / 2
    if (Math.hypot(x, y) < r.width * 0.14) return
    const ang = (Math.atan2(y, x) + Math.PI / 2 + TAU + Math.PI / 8) % TAU
    const i = Math.floor(ang / (TAU / 8)) % 8
    setChord(group.chords[i])
  }, [groupIdx,shift,setChord,song,page,bank])
  const onWheelDown = e => { if (disabled) return; e.preventDefault(); wheelRef.current.setPointerCapture(e.pointerId); wheelDrag.current = true; pickFromPoint(e.clientX, e.clientY); ensureAudio() }
  const onWheelMove = e => { if (wheelDrag.current) pickFromPoint(e.clientX, e.clientY) }
  const onWheelUp = () => { wheelDrag.current = false }

  /* ---------- 键盘 ---------- */
  useEffect(() => {
    const state=keys.current
    const {held,shifts}=state
    const up=e=>{
      held.delete(e.code)
      if(shifts.delete(e.code)&&!shifts.size&&!state.locked){
        // 部分数字键盘会在数字事件前短暂送出 Shift 抬起。
        clearTimeout(state.release)
        state.release=setTimeout(()=>{
          if(!state.locked&&!shifts.size)selectBank(state.index,false)
        },55)
      }
    }
    const reset=()=>{
      clearTimeout(state.release)
      held.clear();shifts.clear()
      if(state.shift!==state.locked)selectBank(state.index,state.locked)
    }
    if(disabled||editing)reset()
    const h=e=>{
      const a=e.target
      if(e.key==='Escape')loopStop.current?.()
      if(editing||disabled||e.ctrlKey||e.metaKey||e.altKey||e.isComposing||a?.isContentEditable||a?.closest?.('textarea,select,input:not([type=range])'))return
      const navigation={Insert:0,End:1,ArrowDown:2,PageDown:3,ArrowLeft:4,Clear:5,ArrowRight:6,Home:7,PageUp:9}
      const k=e.location===3&&Object.hasOwn(navigation,e.key)?'Numpad'+navigation[e.key]:e.code
      const active=songRef.current
      if(Object.hasOwn(bankNavigation,k)){
        e.preventDefault()
        if(!e.repeat)navigateBank(bankNavigation[k])
        return
      }
      if(active){
        if(k==='KeyX'||k.startsWith('Bracket')){
          e.preventDefault()
          if(!e.repeat)flip(k==='BracketLeft'?-1:1)
          return
        }
        if(k==='ShiftLeft'||k==='ShiftRight'||k==='KeyR'||bindings[k])return
        if(k==='ArrowLeft'||k==='ArrowRight'){
          e.preventDefault();active.jump(k==='ArrowLeft'?-1:1);return
        }
      }
      if(k==='ShiftLeft'||k==='ShiftRight'){
        clearTimeout(state.release)
        if(!state.shift)selectBank(state.index,true)
        shifts.add(k)
        return
      }
      if(k==='Space'&&a?.closest?.('audio'))return
      if(k==='KeyR'){e.preventDefault();if(!e.repeat)toggleExtension();return}
      const alt=k==='KeyN'?0:rightCodes.indexOf(k)
      if(alt<0&&!bindings[k]&&!/^(Key[WASDX]|BracketLeft|BracketRight|(?:Numpad|Digit)[0-79])$/.test(k))return
      e.preventDefault()
      if(e.repeat)return
      if(k==='KeyX')return toggleExtension()
      if(k==='Numpad9'||k==='Digit9'){loopStop.current?.();return silence()}
      if(alt>=0)return single(alt,k!=='KeyN')
      if(/^(Numpad|Digit)[67]$/.test(k))return void strum(k.endsWith('7')?'up':'down')
      if(bindings[k]){
        const index=CHORD_GROUPS.findIndex(g=>g.id===bindings[k])
        selectBank(index,state.shift)
        setChord(bank(index,state.shift).chords[0])
        return
      }
      if(k.startsWith('Bracket'))return changeGroup(k==='BracketLeft'?-1:1)
      if(/^[ND]/.test(k)){
        const i=Number(k.slice(-1))
        single(i)
        return
      }
      held.add(k)
      const pos=direction(k,held)
      setChord(active?active.keys[active.page*8+pos]:bank(state.index,state.shift).chords[pos])
      ensureAudio()
    }
    window.addEventListener('keydown',h)
    window.addEventListener('keyup',up)
    window.addEventListener('blur',reset)
    return ()=>{window.removeEventListener('keydown',h);window.removeEventListener('keyup',up);window.removeEventListener('blur',reset)}
  },[editing,bindings,bank,disabled,toggleExtension,selectBank,strum,changeGroup,navigateBank,ensureAudio,single,silence,setChord,flip])

  useEffect(()=>{const state=keys.current;return ()=>clearTimeout(state.release)},[])

  /* ---------- 手柄：左摇杆推和弦，右摇杆当拨弦板，L1 / R1 换组 ---------- */
  useEffect(() => {
    let raf = 0, prevY = null, prevT = 0, prevBtn = [false, false]
    const loop = now => {
      raf = requestAnimationFrame(loop)
      const pads = navigator.getGamepads ? navigator.getGamepads() : []
      const gp = pads && [...pads].find(Boolean)
      setPad(p => (!!gp === p ? p : !!gp))
      if (!gp || disabled || editing) return
      const [lx, ly, , ry] = [gp.axes[0] || 0, gp.axes[1] || 0, gp.axes[2] || 0, gp.axes[3] || 0]
      if (Math.hypot(lx, ly) > 0.6) {
        const ang = (Math.atan2(ly, lx) + Math.PI / 2 + TAU + Math.PI / 8) % TAU
        const name = group.chords[Math.floor(ang / (TAU / 8)) % 8]
        if (name !== chordRef.current) setChord(name)
      }
      const { h: ph } = geo.current
      const y = ph / 2 + ry * ph * 0.5
      if (prevY !== null && voiceRef.current) crossStrings(prevY, y, now - prevT)
      prevY = y; prevT = now
      const b = [gp.buttons[4]?.pressed, gp.buttons[5]?.pressed]
      if (b[0] && !prevBtn[0]) changeGroup(-1)
      if (b[1] && !prevBtn[1]) changeGroup(1)
      if ((b[0] || b[1] || Math.abs(ry) > 0.3) && !voiceRef.current) ensureAudio()
      prevBtn = b
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [disabled, editing, bank, groupIdx, shift, song,page,setChord, crossStrings, changeGroup, ensureAudio])

  /* ---------- 画面 ---------- */
  const seg = (i, r0, r1) => {
    const a0 = -Math.PI / 2 - Math.PI / 8 + i * (TAU / 8) + 0.03, a1 = a0 + TAU / 8 - 0.06
    const p = (r, a) => `${100 + r * Math.cos(a)} ${100 + r * Math.sin(a)}`
    return `M ${p(r1, a0)} A ${r1} ${r1} 0 0 1 ${p(r1, a1)} L ${p(r0, a1)} A ${r0} ${r0} 0 0 0 ${p(r0, a0)} Z`
  }
  const cur = CHORD_LIB[chord]

  return (
    <div className="cf-stage">
      {editing?.bankId&&<CustomEditor key={editing.bankId} bankId={editing.bankId} initial={editing.slot||null} value={bankPages(editing.bankId,custom)} close={()=>editKeys(false)} save={next=>{
        const state=keys.current
        const slot=editing.slot?.index??Math.max(0,bank(state.index,state.shift).chords.indexOf(chordRef.current))
        const saved=persistBank(customRef.current,editing.bankId,next)
        customRef.current=saved
        if(editing.slot){
          state.shift=state.locked=!!editing.slot.page
          lock(state.locked);setShift(state.shift)
        }
        setCustom(saved)
        setChord(next[Number(state.shift)][slot])
        editKeys(false)
      }}/>}
      {editing===true&&<BankEditor current={group.id} bindings={bindings} save={saveBindings} close={()=>editKeys(false)}/>}
      {practice&&<CampPractice size={size} scale={scale} api={api} listener={listener}/>}
      <div className="cf-frame"><div className="cf-photo" aria-hidden="true"><div className="cf-hand" ref={hand}/><LiveFire/><div className="cf-light"/></div>
            <div className="cf-pad" ref={padRef} style={{cursor:horizontal?'ew-resize':'ns-resize'}}
        onPointerDown={onPadDown} onPointerMove={onPadMove} onPointerUp={onPadUp} onPointerCancel={onPadUp}
        aria-label="琴弦区：上下划过琴弦弹奏，慢划拨弦，快划扫弦，轻点单根弦">
        <canvas ref={canvasRef} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }} />
      </div>
</div><div className="cf-dial">
        {!song&&!practice&&!disabled&&!editing&&<RhythmLoops key={group.id} groupId={group.id} chord={chord} ensureAudio={ensureAudio} perform={loopPerform} stopRef={loopStop}/>}
        <svg ref={wheelRef} viewBox="0 0 200 200" style={{ width: '100%', aspectRatio: '1', touchAction: 'none', cursor: 'grab' }}
          onPointerDown={onWheelDown} onPointerMove={onWheelMove} onPointerUp={onWheelUp} onPointerCancel={onWheelUp}
          role="radiogroup" aria-label={`和弦轮，${group.label}`}>
          <defs>
            <radialGradient id="cgWheel" cx="0.5" cy="0.5" r="0.5">
              <stop offset="0%" stopColor="rgba(40,20,8,0.2)" /><stop offset="100%" stopColor="rgba(7,16,18,0.68)" />
            </radialGradient>
          </defs>
          <circle cx="100" cy="100" r="96" fill="url(#cgWheel)" stroke="rgba(255,170,90,0.12)" />
          {group.chords.map((name, i) => {
            if(!name)return null
            const on = name === chord
            const am = -Math.PI / 2 + i * (TAU / 8)
            return (
              <g key={name + i} role="radio" aria-checked={on} aria-label={name}>
                <path d={seg(i, 44, 92)} fill={on ? 'rgba(255,160,80,0.26)' : 'rgba(255,190,130,0.04)'} stroke={on ? 'rgba(255,200,140,0.75)' : 'rgba(255,170,100,0.14)'} strokeWidth={on ? 1.4 : 1} style={{ transition: 'all .18s' }} />
                <text {...(!song?{
                  className:'cf-wheel-name',
                  tabIndex:disabled?-1:0,
                  role:'button',
                  'aria-label':'更换 '+labels[i]+' '+name,
                  onPointerDown:e=>e.stopPropagation(),
                  onClick:e=>{if(!disabled){showHelp(false);editKeys({bankId:group.id,slot:{page:Number(shift),index:i}})}},
                  onKeyDown:e=>{if(!disabled&&(e.key==='Enter'||e.key===' ')){e.preventDefault();e.stopPropagation();showHelp(false);editKeys({bankId:group.id,slot:{page:Number(shift),index:i}})}}
                }:{})} x={100 + 68 * Math.cos(am)} y={100 + 68 * Math.sin(am)} textAnchor="middle" dominantBaseline="central" fontFamily="Georgia, serif" fontSize={name.length > 5 ? 8 : name.length > 3 ? 10 : 14}
                  fill={on ? 'rgba(255,232,196,1)' : 'rgba(255,241,217,0.91)'} style={{ transition: 'fill .18s' }}>{name}{!song&&<title>点击更换 {labels[i]} 的和弦</title>}</text>
                <text x={100 + 86 * Math.cos(am)} y={100 + 86 * Math.sin(am)} textAnchor="middle" dominantBaseline="central" fontFamily="monospace" fontSize="8" fill="rgba(255,225,182,0.72)">{labels[i]}</text>
              </g>
            )
          })}
          <circle cx="100" cy="100" r="40" fill="rgba(7,15,19,0.5)" stroke="rgba(255,170,90,0.2)" />
          <text x="100" y="100" textAnchor="middle" dominantBaseline="central" fontFamily="Georgia, serif" fontSize={chord.length > 5 ? 11 : chord.length > 3 ? 15 : 20} fill="rgba(255,226,186,0.95)">{chord}</text>
        </svg>
        {song?<div className="cf-mini" style={{marginTop:8}}>
          <span style={{maxWidth:'12ch',padding:'5px 8px',overflow:'hidden',textOverflow:'ellipsis'}}>{song.title}</span>
          {song.keys.length>8&&<button onClick={()=>flip()}>{page?'扩展 '+page:'主组'} · X</button>}
          <button onClick={song.exit}>退出</button>
        </div>:<><div className="flex items-center gap-2 mt-2" style={{ fontSize: '11px', color: 'rgba(255,231,199,0.92)', fontFamily: 'Georgia, serif', letterSpacing: '2px' }}>
          <button type="button" onClick={() => navigateBank('first')} title="Z 第一组">|‹</button>
          <button type="button" onClick={() => changeGroup(-1)} title="Q 上一组" aria-label="上一组和弦" style={{ padding: '2px 8px', color: 'rgba(255,231,199,0.92)' }}>‹</button>
          <select className="cf-banks" aria-label="选择和弦组" value={groupIdx} onChange={e=>{selectBank(Number(e.target.value),keys.current.shift);e.target.blur()}}>
            {CHORD_GROUPS.map((g,i)=><option key={g.id} value={i}>{i+1}. {g.label}{shift?' · X':''}</option>)}
          </select>
          <button type="button" onClick={() => changeGroup(1)} title="E 下一组" aria-label="下一组和弦" style={{ padding: '2px 8px', color: 'rgba(255,231,199,0.92)' }}>›</button>
          <button type="button" onClick={() => navigateBank('last')} title="C 最后一组">›|</button>
        </div>
        <div className="cf-mini">
          <button aria-pressed={shift} title="X 或 R 切换主组与扩展" onClick={toggleExtension}>{shift?(locked?'回主组':'临时扩展'):'扩展'} · X</button>
          <button aria-label={'编辑 '+CHORD_GROUPS[groupIdx].label+' 和弦'} aria-haspopup="dialog" disabled={disabled} onClick={()=>{showHelp(false);editKeys({bankId:group.id})}}>编辑</button>
          <button aria-label="换组快捷键" aria-haspopup="dialog" onClick={()=>{showHelp(false);editKeys(true)}}>键位{codeFor(bindings,group.id)?.slice(3) && ' · '+codeFor(bindings,group.id).slice(3)}</button>
          <button aria-expanded={help} aria-label="演奏提示" onClick={()=>showHelp(!help)}>?</button>
        </div>
        </>}
        {!song&&<small style={{color:'#fff2d9',marginTop:5,whiteSpace:'nowrap',textShadow:'0 1px 4px #000'}}>点和弦名更换 · 点扇区演奏</small>}
        {song?.tab&&guide?<Picking {...{guide,song,chord,glow}}/>:showFingering&&cur&&(song||!help)&&<ChordGrip glow={glow} name={chord} shape={cur.shape} shortcut={labels[group.chords.indexOf(chord)]}/>}
        {help&&!song&&<div className="cf-help">Q/E 前后换组 · Z/C 首末组<br/>[ ] 换组 · WASD 选和弦<br/>X/R 切换扩展 · Shift 临时扩展<br/>0 至 5 拨弦 · 6 ↓ 7 ↑ · 9 止音<br/>空格 J K L ; ' · 六弦至一弦</div>}
      </div>

      <div className="cf-playing">
        <button onClick={()=>setHorizontal(v=>!v)} title="切换滑动方向">{horizontal?'↔ 左右滑动':'↕ 上下滑动'}</button>
        <span>轻拨琴弦</span>
        <button onClick={()=>strum('down')} aria-label="向下扫弦">↓ 扫弦</button>
        <button onClick={()=>strum('up')} aria-label="向上扫弦">↑ 扫弦</button>
      </div>
      {pad&&<div className="cf-keys">左摇杆选和弦　右摇杆拨弦　L1 / R1 换组</div>}
    </div>
  )
}
