'use client'
// 目标路径：components/CampfireSpace.js

import { useState, useRef, useEffect, useCallback } from 'react'
import CampRecorder from './CampRecorder'
import dynamic from 'next/dynamic'
import {supabase} from '@/lib/supabase'
import ResidencyExitButton from '@/components/ResidencyExitButton'
import CampfireGuitar from '@/components/CampfireGuitar'
import CampfirePiano from './CampfirePiano'
import {voicing} from './campKeys'

const CampScore=dynamic(()=>import('./CampScore'),{ssr:false})

const FONTS = [
  { id: 'serif', label: '宋体', family: '"Noto Serif SC", "Source Han Serif SC", serif' },
  { id: 'kai', label: '楷体', family: '"LXGW WenKai", "楷体", KaiTi, serif' },
  { id: 'sans', label: '黑体', family: '"Noto Sans SC", "Source Han Sans SC", sans-serif' },
]

const tones=[['原声民谣',0,0,0,24,30],['温暖木吉他',3,1,-4,12,24],['尼龙模拟',1,2,-7,9,18],['爵士暖音',4,2,-9,8,16],['空灵混响',-2,0,3,48,42]]
const ranges=[['低音',-10,10],['中音',-10,10],['高音',-10,10],['混响',0,65],['延音',4,50],['琴声',0,100]]
const original=[...tones[0].slice(1),95]
function Mixer({mix,save,vol,setVol,source,api,song,capo,change,close}){
 async function listen(){
   const v=await api.current?.audio()
   if(!v)return
   if(source==='failed')v.load()
   v.preview(capo)
 }
 return <aside className="cf-vol" aria-label="吉他调音台">
  <header>吉他调音台<button onClick={close} aria-label="关闭调音台">×</button></header>
  <div>
    <b>变调夹</b>
    <button aria-label="降低一品" disabled={!capo} onClick={()=>change(capo-1)}>−</button>
    <select aria-label="变调夹品位" value={capo} onChange={e=>{change(+e.target.value);e.target.blur()}}>
     {Array.from({length:13},(_,i)=><option key={i} value={i}>{i?i+' 品':'不夹'}</option>)}
    </select>
    <button aria-label="升高一品" disabled={capo===12} onClick={()=>change(capo+1)}>＋</button>
    <button onClick={()=>change(null)}>{song?'原谱 '+song.capo+' 品':'归零'}</button>
  </div>
  <div className="cf-tones">{tones.map(([name,...values])=><button key={name} aria-pressed={values.every((v,i)=>mix[i]===v)} onClick={()=>save([...values,mix[5]])}>{name}</button>)}</div>
  {ranges.map(([label,min,max],i)=><label key={label}>{label}<input type="range" aria-label={label} min={min} max={max} value={mix[i]} onChange={e=>save(mix.map((v,j)=>j===i?+e.target.value:v))}/><span>{i===4?(mix[i]/10).toFixed(1)+'s':mix[i]+(min<0?' dB':'%')}</span></label>)}
  <label>火声<input aria-label="篝火音量" type="range" value={Math.round(vol*100)} onChange={e=>setVol(+e.target.value/100)}/><span>{Math.round(vol*100)}%</span></label>
  <footer><small>{{idle:'未启音',loading:'加载中 · 合成音',ready:'原声采样',failed:'加载失败 · 合成音'}[source]}</small>
    <button onClick={listen}>{source==='failed'?'重试':'试听'}</button>
    <button onClick={()=>{save(original);setVol(.5)}}>重置音色</button></footer>
 </aside>
}

// Anchors measured in the native 1672 x 941 campfire photograph.
// Each point sits just to the nut side of its corresponding fret wire.
const capoAnchors=[
 [1390,640,0.96],[1377,643,0.96],[1338,647,0.97],
 [1297,651,0.98],[1255,655,0.99],[1211,660,1.00],
 [1167,665,1.01],[1124,669,1.02],[1084,674,1.03],
 [1045,678,1.04],[1010,682,1.05],[976,686,1.06],[944,690,1.07]
]
function CapoRitual({capo,change}){
 const [x,y,scale]=capoAnchors[capo]||capoAnchors[0]
 return <>
  <div className="cf-capo-frame" aria-hidden="true">
   <svg viewBox="0 0 1672 941" preserveAspectRatio="none">
    <defs>
     <linearGradient id="cfCapoMetal" x1="0" y1="0" x2="1" y2="0"><stop stopColor="#3d3530"/><stop offset=".26" stopColor="#a99477"/><stop offset=".48" stopColor="#e5c69b"/><stop offset=".66" stopColor="#78634e"/><stop offset="1" stopColor="#292421"/></linearGradient>
     <mask id="cfCapoOcclusion" maskUnits="userSpaceOnUse" x="0" y="0" width="1672" height="941">
      <rect width="1672" height="941" fill="white"/>
      <path d="M1295 608 Q1295 595 1309 599 Q1324 604 1327 622 L1314 636 Q1339 637 1343 653 L1349 690 Q1353 726 1333 751 L1315 786 L1280 806 L1239 778 L1228 751 Q1228 733 1238 719 L1234 696 Q1218 678 1230 655 Q1241 642 1254 651 L1277 676 Q1262 651 1271 640 Q1281 629 1298 637 Z" fill="black"/>
     </mask>
    </defs>
    <g mask="url(#cfCapoOcclusion)">
     <g className="cf-capo-slide" style={{transform:'translate('+x+'px,'+y+'px) rotate(-8deg) scale('+scale+')',opacity:capo?1:0}}>
      <g key={capo} className="cf-capo-clamp">
       <rect x="-10" y="-40" width="19" height="80" rx="7" fill="#110e0c" opacity=".65" transform="translate(3 3)"/>
       <rect x="-8" y="-42" width="16" height="84" rx="5" fill="url(#cfCapoMetal)" stroke="#44342a" strokeWidth="1.2"/>
       <rect x="-3" y="-33" width="7" height="66" rx="2" fill="#302720" stroke="#77604b" strokeWidth=".6"/>
       <path d="M5 -40 Q17 -43 18 -28 L18 28 Q17 43 5 43" stroke="#9b7f5f" strokeWidth="5" fill="none" strokeLinecap="round"/>
       <path d="M16 -36 L30 -56 Q34 -59 37 -55 L35 -50 L21 -27" fill="url(#cfCapoMetal)" stroke="#4f4035" strokeWidth="1"/>
       <path d="M-5 -37 V-6" stroke="#e5c49c" strokeWidth="1.5" opacity=".65"/>
       <circle cx="17" cy="-30" r="3.5" fill="#4a3b30" stroke="#bc9e75"/>
      </g>
     </g>
    </g>
   </svg>
  </div>
  <div className="cf-capo-compact" aria-label={'变调夹 '+(capo?capo+' 品':'未夹')}>
   <button title="减号键降一品" aria-label="降低变调夹一品" disabled={capo===0} onClick={()=>change(capo-1)}>−</button>
   <span key={capo} className="cf-capo-mark" aria-live="polite">CAPO {capo?capo+' 品':'OPEN'}</span>
   <button title="等号键升一品" aria-label="升高变调夹一品" disabled={capo===12} onClick={()=>change(capo+1)}>＋</button>
  </div>
 </>
}
export default function CampfireSpace() {
  const [instrument,setInstrument]=useState('guitar')
  const switchInstrument=(next,e)=>{
    e.currentTarget.blur()
    if(next===instrument)return
    if(instrument==='guitar')window.dispatchEvent(new Event('campfire:save-before-switch'))
    setInstrument(next)
  }
  return <>
    {instrument==='guitar'?<CampfireGuitarRoom/>:<CampfirePiano/>}
    <nav className="cf-instrument-switch" aria-label="乐器切换">
      <button type="button" aria-pressed={instrument==='guitar'} onClick={e=>switchInstrument('guitar',e)}>吉他</button>
      <button type="button" aria-pressed={instrument==='piano'} onClick={e=>switchInstrument('piano',e)}>钢琴</button>
    </nav>
    <style>{`
      .cf-instrument-switch{position:fixed;top:16px;left:112px;z-index:101;display:flex;gap:2px;padding:3px;background:#0711179c;border:1px solid #dec3a12c;border-radius:22px;backdrop-filter:blur(9px);color:#e7d4b299;font:12px system-ui;white-space:nowrap}
      .cf-instrument-switch button{padding:5px 13px;border:0;border-radius:17px;background:transparent;color:inherit;cursor:pointer;min-height:26px}
      .cf-instrument-switch button[aria-pressed=true]{background:#cbb38b23;color:#ffe1b5}
      .cf-instrument-switch button:hover{color:#ffe3ba}
      .cf-instrument-switch button:focus-visible{outline:2px solid #ffe0ae}
      @media(max-width:720px){.cf-instrument-switch{top:55px;left:16px}}
      @media(max-height:450px) and (min-width:721px){.cf-instrument-switch{top:8px}}
    `}</style>
  </>
}
function CampfireGuitarRoom() {
  const api=useRef(null),listener=useRef(null)
  const [song,setSong]=useState(null)
  const [group,onBank]=useState(null)
  const [size,resizeChords]=useState(32)
  useEffect(()=>{try{const n=Number(localStorage.getItem('cf-chord-size'));if(n>=16&&n<=52)resizeChords(n)}catch{}},[])
  const scale=n=>{resizeChords(n);try{localStorage.setItem('cf-chord-size',String(n))}catch{}}
  const [practice,train]=useState(false)
  const [notes,setNotes]=useState(false)
  const controls=useRef(null), melody=useRef(null)
  const [score,setScore]=useState(false)
  const [account,setAccount]=useState(null)
  const [granted,grant]=useState(null)
  const allowed=!!account&&granted===account
  useEffect(()=>{
    const {data}=supabase.auth.onAuthStateChange((_,session)=>setAccount(session?.user?.id??null))
    return ()=>data.subscription.unsubscribe()
  },[])
  useEffect(()=>{
    let current=true
    setScore(false);setSong(null);grant(null)
    if(account){
      supabase.rpc('can_use_campfire_songs').then(({data,error})=>{
        if(current&&!error&&data===true)grant(account)
      })
    }
    return ()=>{current=false}
  },[account])
  const audioRef = useRef(null)
  const lastChordAtRef = useRef(0)

  const [text, setText] = useState('')
  const [font, setFont] = useState(0)
  const [textColor, setTextColor] = useState('#f5e6d0')
  const [source,setSource]=useState('idle')
  const [mix,setMix]=useState(original)
  const [free,setFree]=useState(0),[override,overrideSong]=useState(null)
  const currentSong=allowed&&score&&!notes?song:null
  const capo=currentSong?(override?.song===currentSong?override.fret:currentSong.capo):free
  function change(fret){
    if(fret!==null)fret=Math.max(0,Math.min(12,Math.round(Number(fret)||0)))
    if(currentSong)overrideSong(fret===null?null:{song:currentSong,fret})
    else setFree(fret??0)
  }
  useEffect(()=>{
    try{
      const saved=JSON.parse(localStorage.getItem('cf.mix.1'))
      if(Array.isArray(saved)&&saved.length===6&&ranges.every(([,a,b],i)=>Number.isInteger(saved[i])&&saved[i]>=a&&saved[i]<=b))setMix(saved)
    }catch{}
  },[])
  function saveMix(m){setMix(m);try{localStorage.setItem('cf.mix.1',JSON.stringify(m))}catch{}}
  const [vol, setVol] = useState(0.5)
  const [topHover, setTopHover] = useState(false)
  const [deckHover, setDeckHover] = useState(false)
  const [showMixer, setShowMixer] = useState(false)
  const [saved, setSaved] = useState(null)

  const [chordSequence, setChordSequence] = useState([])
  const [chosenNote,setChosenNote]=useState(-1),[noteEdit,setNoteEdit]=useState(''),[noteMsg,setNoteMsg]=useState('')
  const notesLoaded=useRef(false)
  const [showFingering, setShowFingering] = useState(true)
  const [isPlayingMode, setIsPlayingMode] = useState(true)

  useEffect(() => {
    try {
      const s = localStorage.getItem('campfire_text'); if (s) setText(s)
      const f = localStorage.getItem('campfire_font'); if (f) setFont(parseInt(f))
      const c = localStorage.getItem('campfire_color'); if (c) setTextColor(c)
      const seq=JSON.parse(localStorage.getItem('campfire_chords_v2')||'[]');if(Array.isArray(seq))setChordSequence(seq.filter(v=>v&&voicing(v.name)&&Number.isInteger(v.capo)&&v.capo>=0&&v.capo<=12).slice(-64))
    } catch (e) {}
  }, [])

  useEffect(() => {
    const t = setInterval(() => { try { localStorage.setItem('campfire_text', text); setSaved(new Date()) } catch (e) {} }, 8000)
    return () => clearInterval(t)
  }, [text])

  useEffect(()=>{if(!notesLoaded.current){notesLoaded.current=true;return}try{localStorage.setItem('campfire_chords_v2',JSON.stringify(chordSequence))}catch{}},[chordSequence])
  useEffect(() => { try { localStorage.setItem('campfire_font', String(font)) } catch (e) {} }, [font])
  useEffect(() => { try { localStorage.setItem('campfire_color', textColor) } catch (e) {} }, [textColor])

  function saveNow() { try { localStorage.setItem('campfire_text', text); setSaved(new Date()) } catch (e) {} }
  useEffect(()=>{
    window.addEventListener('campfire:save-before-switch',saveNow)
    return ()=>window.removeEventListener('campfire:save-before-switch',saveNow)
  },[text])
  function exportTxt() {
    if (!text.trim() && chordSequence.length === 0) return
    const header = chordSequence.length > 0 ? `${chordSequence.map(v=>v.name+(v.capo?' (夹'+v.capo+')':'')).join(' · ')}\n火前，${new Date().toLocaleDateString('zh-CN')}\n\n---\n\n` : ''
    const content = header + (text || '')
    const b = new Blob([content], { type: 'text/plain;charset=utf-8' })
    const u = URL.createObjectURL(b)
    const a = document.createElement('a'); a.href = u; a.download = `campfire_${new Date().toISOString().slice(0,10)}.txt`; a.click(); URL.revokeObjectURL(u)
  }

  function clearSequence() { setChordSequence([]);setChosenNote(-1);setNoteMsg('') }
  async function auditionNote(v,i){
    setChosenNote(i);setNoteEdit(v.name);setNoteMsg('')
    try{if(!await api.current?.audition?.(v.name,null,v.capo))setNoteMsg('声音尚未准备好，请再试。')}catch{setNoteMsg('试听失败，请检查声音权限。')}
  }
  function reviseNote(){
    const name=noteEdit.trim().replaceAll('♯','#').replaceAll('♭','b')
    if(!voicing(name)){setNoteMsg('无法识别此和弦，请核对名称。');return}
    setChordSequence(seq=>seq.map((v,i)=>i===chosenNote?{...v,name}:v))
    setNoteMsg('已更换，可以再次点击试听。')
  }

  useEffect(() => {
    const audio = new Audio('/audio/campfire.mp3')
    audio.loop = true; audio.volume = vol
    audioRef.current = audio
    audio.play().catch(() => {})
    const resume = () => audio.play().catch(() => {})
    const evts = ['click', 'keydown', 'touchstart']
    evts.forEach(e => document.addEventListener(e, resume, { once: true }))
    return () => { audio.pause(); audio.src = ''; evts.forEach(e => document.removeEventListener(e, resume)) }
  }, [])

  useEffect(() => { if (audioRef.current) audioRef.current.volume = vol }, [vol])

  // 弹出一个和弦就记进和弦行：换了和弦，或同一个和弦隔了两秒以上再弹，才记一笔
  const onChordPlayed = useCallback((name,fret=0) => {
    const now = performance.now()
    setChordSequence(seq => {
      const last = seq[seq.length - 1]
      if (last?.name === name && last?.capo === fret && now - lastChordAtRef.current < 2000) { lastChordAtRef.current = now; return seq }
      lastChordAtRef.current = now
      return [...seq, {name,capo:fret}].slice(-64)
    })
  }, [])

  useEffect(() => {
    const handler = (e) => {
      if (e.key === 's' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); saveNow(); return }
      const focused = document.activeElement
      if(e.isComposing||e.ctrlKey||e.metaKey||e.altKey||focused?.isContentEditable||focused?.closest?.('textarea,input,select,dialog[open]')||document.querySelector('dialog[open]'))return
      if((e.code==='Minus'||e.code==='Equal')&&!e.repeat){e.preventDefault();change(capo+(e.code==='Equal'?1:-1));return}
      if (e.key === 'Escape') {if(showMixer){setShowMixer(false);return}if(notes)setNotes(false);else {setScore(false);train(false)}}
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  })

  return <main className="cf-room">
    {allowed&&<CampScore capo={capo} uid={account} setSong={setSong} size={size} scale={scale} group={group} api={api} listener={listener} open={score&&!notes} controls={controls} melody={melody}/>}
    <CampfireGuitar song={currentSong} mix={mix} capo={capo} setReady={setSource} size={size} scale={scale} api={api} listener={listener} onBank={onBank} practice={practice} controls={controls} melody={melody} onChordPlayed={onChordPlayed} showFingering={showFingering} disabled={notes}/>
    <CapoRitual capo={capo} change={change}/>
    <ResidencyExitButton theme="dark"/>
    <div className="cf-title">CAMPFIRE　·　篝火</div>
    <div className="cf-tools">
      <CampRecorder api={api}/>
      <button aria-pressed={practice} onClick={()=>{train(!practice);setNotes(false);setScore(false);setShowMixer(false)}}>练习</button>
      {allowed&&<button aria-pressed={score} onClick={()=>{train(false);setScore(!score);setNotes(false)}}>我的曲谱</button>}
      <button aria-pressed={showFingering} onClick={()=>setShowFingering(!showFingering)}>指法</button>
      <button aria-expanded={showMixer} onClick={()=>setShowMixer(!showMixer)}>调音台{capo?' · '+capo+'品':''}</button>
      <button aria-expanded={notes} onClick={()=>{train(false);setNotes(!notes)}}>手记 {chordSequence.length||''}</button>
    </div>
    {showMixer&&<Mixer {...{mix,vol,setVol,source,api,capo,change}} song={currentSong} save={saveMix} close={()=>setShowMixer(false)}/>}
    {notes&&<aside className="cf-notes">
      <header>篝火手记 <button onClick={()=>{saveNow();setNotes(false)}}>收起 ×</button></header>
      <div className="cf-note-chords">{chordSequence.length?chordSequence.map((v,i)=><button key={i} aria-pressed={chosenNote===i} onClick={()=>auditionNote(v,i)} title={'试听 '+v.name+' · '+v.capo+' 品'}>{i+1}. {v.name}{v.capo?<small> 夹{v.capo}</small>:null}</button>):<p>弹奏后，和弦会记在这里。</p>}</div>
      {chosenNote>=0&&chordSequence[chosenNote]&&<div className="cf-note-edit"><input aria-label="修正记录和弦" value={noteEdit} onChange={e=>setNoteEdit(e.target.value)}/><button onClick={reviseNote}>替换</button><button onClick={()=>{setChordSequence(seq=>seq.filter((_,i)=>i!==chosenNote));setChosenNote(-1);setNoteMsg('已删除')}}>删除此项</button></div>}
      {noteMsg&&<small role="status">{noteMsg}</small>}
      <button onClick={clearSequence}>清空和弦</button>
      <textarea aria-label="歌词" value={text} onChange={e=>setText(e.target.value)} style={{color:textColor,fontFamily:FONTS[font]?.family}} placeholder="火前，先有旋律，再有词。"/>
      <div>{FONTS.map((f,i)=><button key={i} aria-pressed={font===i} onClick={()=>setFont(i)}>{f.label}</button>)} <input type="color" aria-label="文字颜色" value={textColor} onChange={e=>setTextColor(e.target.value)}/></div>
      <div><button onClick={saveNow}>保存</button><button onClick={exportTxt}>导出文本</button> {saved&&<small>已保存于 {saved.toLocaleTimeString()}</small>}</div>
    </aside>}
    <style>{`
      .cf-room{position:fixed;inset:0;background:#060e11;color:#ffead1;font:14px Georgia,serif;overflow:hidden;isolation:isolate}
      .cf-stage{position:absolute;inset:0}.cf-room button{color:inherit;cursor:pointer;min-height:38px;padding:6px 10px;transition:color .2s}
      .cf-room button:hover,.cf-room button[aria-pressed=true]{color:#ffb464}
      .cf-score{position:absolute;z-index:2;left:3%;top:max(68px,10%);width:min(46vw,640px);max-height:49dvh;overflow:auto;background:linear-gradient(125deg,#0c191bf5,#241811dd);backdrop-filter:blur(14px);border:1px solid #ffdda544;box-shadow:0 16px 56px #0003;border-radius:17px;padding:12px 16px;scrollbar-width:thin}
      .cf-score .cf-line{display:flex;align-items:center;gap:5px;flex-wrap:wrap}
      .cf-line label,.cf-score .cf-line button{position:relative;padding:6px 9px;font-size:13px;min-height:30px;cursor:pointer;border-radius:8px;background:#ffffff0c}
      .cf-line label{color:#ffce92;border:1px solid #ffc18538;overflow:hidden}
      .cf-line label:focus-within{outline:1px solid #ffc185}
      .cf-line input[type=file]{position:absolute;inset:0;width:100%;opacity:0;cursor:pointer}
      .cf-line span{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
      .cf-score p,.cf-score small{line-height:1.7;font-size:12px;color:#d6c6b3;margin:6px 0}
      .cf-score small{opacity:.8}.cf-score audio{min-width:130px;flex:1;height:30px;margin:8px 0;filter:invert(1);opacity:.85}
      .cf-paper{max-height:32dvh;overflow:auto;scrollbar-width:thin;margin-top:6px}
      .cf-score .cf-token{padding:0;min-height:0;color:#ffc375;font:inherit}
      @media(max-width:800px){.cf-score{width:55%;padding:9px}.cf-tools{font-size:12px}.cf-room .cf-tools button{padding:4px 6px}}
      @media(max-aspect-ratio:4/5){.cf-score{width:94%;top:62px;max-height:31dvh}.cf-stage:has(.cf-school) .cf-dial,.cf-score:not([hidden])~.cf-stage .cf-dial{top:41%;width:min(30vw,15dvh);right:2%}.cf-paper{max-height:16dvh}}
      .cf-frame{position:absolute;left:50%;top:50%;width:min(100vw,194dvh);height:min(100dvh,64vw);transform:translate(-50%,-50%);user-select:none}
      .cf-photo,.cf-hand,.cf-light{position:absolute;inset:0;background:url('/campfire-dusk.webp') center/100% 100% no-repeat;pointer-events:none}
      .cf-photo{mask-image:linear-gradient(transparent,#000 7%,#000 88%,transparent)}
      .cf-hand{mask-image:radial-gradient(ellipse 11% 16% at 24% 70%,black 56%,transparent);transform-origin:15% 63%}
      .cf-light{background:radial-gradient(ellipse 54% 74% at 7% 88%,#ff832936,transparent);animation:cfGlow 2.3s ease-in-out infinite alternate;mix-blend-mode:screen}
      @keyframes cfGlow{0%,50%{opacity:.26}28%,74%{opacity:.88}100%{opacity:.55}}
      .cf-dial{position:absolute;right:9%;top:13%;width:min(22vw,32dvh);display:flex;flex-direction:column;align-items:center;filter:drop-shadow(0 2px 7px #000)}
      .cf-dial svg{flex-shrink:0}.cf-dial button{font-size:22px;min-width:42px}
      .cf-pad{position:absolute;left:13.5%;top:63%;width:51%;height:27%;touch-action:none}
      .cf-pad canvas{transform:skewY(-5.7deg);pointer-events:none}
      .cf-title,.cf-playing,.cf-keys,.cf-tools,.cf-vol{position:fixed;text-shadow:0 2px 5px black;display:flex;align-items:center;z-index:3}
      .cf-title{top:25px;left:50%;transform:translateX(-50%);letter-spacing:5px;font-size:12px;white-space:nowrap}
      .cf-tools,.cf-vol{right:3%;top:14px;border-radius:30px;background:#08121499;border:1px solid #f6d6b12b;padding:0 7px}
      .cf-room .cf-vol{display:block;top:60px;z-index:6;width:min(335px,94vw);max-height:calc(100dvh - 70px);overflow:auto;padding:10px 16px;border-radius:18px;background:#101c1df7;color:#ffead1;accent-color:#ffbc79;box-shadow:0 15px 40px #0007}
      .cf-vol :is(header,footer,div){display:flex;align-items:center;justify-content:space-between;gap:4px}
      .cf-vol header{font-size:18px}.cf-vol .cf-tones{flex-wrap:wrap;justify-content:start;margin:12px 0}
      .cf-room .cf-vol button,.cf-vol select{font-size:13px;padding:4px 8px;border-radius:9px;min-height:30px;background:#ffe5bb10;border:1px solid #ffd69830}
      .cf-room .cf-vol button[aria-pressed=true]{color:#261805;background:#ffc888;text-shadow:none}
      .cf-vol label{display:grid;grid-template-columns:38px 1fr 52px;align-items:center;min-height:32px;gap:6px}.cf-vol input{width:100%;min-width:0}.cf-vol span{text-align:right;font:12px monospace}
      .cf-vol footer{margin:12px 0 3px}.cf-vol small{color:#ffd499}
      .cf-playing,.cf-keys{left:50%;transform:translateX(-50%);white-space:nowrap}
      .cf-playing{bottom:5%;background:#081113a6;border-radius:32px;padding:2px 12px;gap:7px;border:1px solid #ffe5c333;backdrop-filter:blur(9px)}
      .cf-keys{bottom:1%;opacity:.8;font-size:11px;letter-spacing:1px}
      @media(max-width:1080px){.cf-title{display:none}}
      @media(max-width:490px){.cf-room .cf-tools button{font-size:11px;padding:3px 4px}.cf-tools{right:1%;padding:0 3px}}
      .cf-chart{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,max(24%,calc(var(--sz) * 2.9))),1fr));margin:12px 0;row-gap:10px}
      .cf-room .cf-chart button{font:var(--sz)/1.26 Georgia,serif;padding:4px 1px;border-left:1px solid #ffdda543;color:#ffedcf;font-variant-numeric:lining-nums}
      .cf-room .cf-chart button:is(:hover,[aria-pressed=true]){color:#ffc075;background:#ffac4914}
      .cf-charthead,.cf-mini,.cf-font,.cf-pattern{display:flex;align-items:center;gap:5px}
      .cf-charthead{justify-content:space-between;color:#d3b997;font-size:12px;margin-top:8px}
      .cf-font{margin-left:auto}.cf-room .cf-font button,.cf-room .cf-mini button,.cf-room .cf-guide{padding:3px 8px;font-size:13px;min-height:30px;min-width:28px;border:1px solid #ffd79635;border-radius:20px}
      .cf-room .cf-font button:disabled{opacity:.4}.cf-mini{white-space:nowrap;background:#071014b0;border-radius:24px}
      .cf-help{font-size:12px;line-height:1.8;background:#091317eb;padding:10px;border-radius:10px;white-space:nowrap;position:absolute;top:100%;right:0}
      .cf-room .cf-guide{border:0;padding-left:0;color:#cda879}.cf-pattern{justify-content:space-around;background:#ffffff07;border-radius:7px;padding:7px 1px;flex-wrap:wrap}
      .cf-pattern span{display:grid;place-items:center;font-size:14px;min-width:22px;color:#ffdbac}.cf-pattern span small{margin:0;font-size:11px}
      .cf-school{margin-top:6px}.cf-room .cf-school p{font-size:14px}
      @media(max-width:540px){.cf-dial .cf-mini button{padding:2px 5px;font-size:11px}.cf-pattern span{font-size:12px}}
      .cf-notes{position:absolute;z-index:6;right:2%;top:8%;bottom:7%;width:min(420px,96%);display:flex;flex-direction:column;gap:12px;background:#081216ef;backdrop-filter:blur(14px);border:1px solid #ffdaa63b;border-radius:18px;padding:22px;overflow:auto}
      .cf-notes header{display:flex;align-items:center;justify-content:space-between;font-size:19px}.cf-notes p{line-height:1.7;max-height:20%;overflow:auto}
      .cf-notes textarea{flex:1;min-height:90px;background:#ffffff08;padding:14px;line-height:2;border-radius:10px;resize:none}
      @media(max-aspect-ratio:6/5){.cf-frame{width:154vw;height:min(91vw,84dvh);left:65%;top:49%}.cf-dial{position:fixed;right:4%;top:12%;width:min(26vw,26dvh)}.cf-title{display:none}.cf-playing,.cf-keys{bottom:3%}.cf-playing{left:50%;font-size:12px;gap:0;padding:0 5px}.cf-keys{display:none}}
      @media(max-aspect-ratio:4/5){.cf-frame{width:183vw;height:min(110vw,72dvh);left:70%;top:57%}.cf-dial{right:5%;top:10%;width:min(38vw,21dvh)}.cf-playing{left:50%;bottom:5%}}
      @media(max-height:550px){.cf-keys{display:none}.cf-playing{bottom:0;font-size:12px}.cf-title{display:none}.cf-dial{top:14%}.cf-tools{top:4px}}
      .cf-dial{right:5%;top:max(68px,11dvh)}
      .cf-room .cf-chart button[data-hit=true],.cf-pattern span[data-hit=true]{background:#71e3a022;color:#71e3a0}
      .cf-room .cf-chart button[data-hit=false],.cf-pattern span[data-hit=false]{background:#ff827722;color:#ff8277}
      .cf-charthead{flex-wrap:wrap}.cf-pattern span{border-bottom:1px solid transparent}
      .cb{margin-top:10px;border-top:1px solid #ffd99f24;padding-top:10px}
      .cb select,.cb input:not([type=file]),.cb textarea{background:#111d20;color:#ffdfb8;border-radius:8px;border:1px solid #ffdcad40;padding:6px;min-width:0;max-width:100%}
      .cb textarea{width:100%;height:110px;margin-top:9px}.cb input:not([type=file]){flex:1}
      .cb .cf-line span{white-space:nowrap}.cb .cf-line{margin-bottom:5px}
      .cb .cf-line button.cb-gold{background:#ffcb8b;color:#2f1d0a}.cb button:disabled{opacity:.45}
      .cb-row,.cb-run{display:flex;align-items:center;gap:4px;border-top:1px solid #ffdfbc1f;padding:5px}
      .cb-row button:nth-child(2){flex:1;text-align:left;overflow-wrap:anywhere;font-size:17px}
      .cb-row button:last-child{font-size:12px;color:#e6b5a5}
      .cb-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(112px,1fr));gap:7px}
      .cb-grid label{display:flex;align-items:center;justify-content:space-between;gap:3px;color:#ffca85}
      .cf-room .cf-score:has(.cb-follow){max-height:76dvh}
      .cb-follow{position:sticky;top:0;z-index:1;background:#131b1cf7;border-radius:10px}
      @media(max-aspect-ratio:4/5){.cf-room .cf-score:has(.cb-follow){max-height:32dvh}.cb-follow{position:static}}
      @media(max-height:500px){.cb-follow{position:static}}
      .cb-grid select{width:65px}.cb-run{overflow:auto;align-items:stretch}
      .cf-room .cb-run button{flex:1;font:var(--note) Georgia,serif;border-radius:9px;padding:3px}
      .cf-room .cb-run button[aria-pressed=true]{background:#ffc6791c;box-shadow:inset 0 0 0 1px #ffbe8080}
      .cb-run small{display:block;font:12px/1.6 monospace;white-space:nowrap}
      .cf-room .cb-run button:is(:first-child,:last-child){flex:0;font-size:20px}
      .cf-bind{margin:auto;width:min(440px,94vw);max-height:90dvh;overflow:auto;background:linear-gradient(140deg,#142022,#211910);color:#ffe8cc;padding:18px;border:1px solid #ffd59155;border-radius:18px;box-shadow:0 16px 60px #0008}
      .cf-bind::backdrop{background:#02070899;backdrop-filter:blur(5px)}
      .cf-bind header,.cf-bind footer,.cf-bind label{display:flex;align-items:center;justify-content:space-between}
      .cf-bind header{font-size:19px;letter-spacing:2px}.cf-bind p{color:#dcc1a2;font-size:13px;margin:10px 0;line-height:1.6}
      .cf-bind section{display:grid;grid-template-columns:1fr 1fr;gap:7px}
      .cf-bind label{padding:5px 8px;background:#ffffff09;border-radius:9px;border:1px solid transparent}
      .cf-bind label[data-current=true]{border-color:#ffc07b99;color:#ffc07b}
      .cf-bind select{background:#11191b;color:#ffdaab;border:1px solid #ffdcad47;border-radius:7px;width:55px;height:34px;text-align:center;cursor:pointer;font:16px monospace}
      .cf-room .cf-bind footer button:last-child{background:#ffc589;color:#261609;border-radius:24px;padding:6px 20px}
      @media(max-width:480px){.cf-bind{padding:12px}.cf-bind label{font-size:12px;padding:4px}.cf-bind select{width:46px}.cf-dial .cf-mini{align-self:end;gap:2px}.cf-room .cf-mini button{font-size:11px;padding:3px 5px}}
      .cf-banks{background:#0f181bd9;color:#ffe1ba;font:15px Georgia,serif;text-align:center;cursor:pointer;padding:4px 6px;border:1px solid #ffce9838;border-radius:15px}
      .cf-room select,.cf-room select option,.cf-room select optgroup{color-scheme:dark;background-color:#122023!important;color:#fff3da!important;-webkit-text-fill-color:#fff3da}
      .cf-room .cf-wheel-name{cursor:pointer;pointer-events:bounding-box;fill:#fff5da;paint-order:stroke;stroke:#100d09;stroke-width:1.3px}
      .cf-room .cf-wheel-name:hover{fill:#ffca7a;text-decoration:underline}
      .cf-room .cf-custom{color-scheme:dark;background:linear-gradient(140deg,#132428,#221c16);color:#fff4df}
      .cf-room .cf-custom p{color:#f3d5ad}
      .cf-room .cf-custom button{color:#fff6e3!important;-webkit-text-fill-color:currentColor;line-height:1.25}
      .cf-room .cf-custom .cf-slot,.cf-room .cf-custom :is(.cf-roots,.cf-choices) button{font:600 17px Georgia,serif;border:1px solid #63817e;border-radius:9px;background:#1a3436;min-height:36px;padding:5px 3px}
      .cf-room .cf-custom .cf-slot span{float:right;padding-right:6px;color:#ffd799}
      .cf-room .cf-custom .cf-slot[data-layer="1"]{background:#3c2c21;border-color:#957554}
      .cf-room .cf-custom .cf-roots,.cf-room .cf-custom .cf-choices{display:grid;gap:6px;grid-template-columns:repeat(6,1fr)}
      .cf-room .cf-custom .cf-choices{grid-template-columns:repeat(3,1fr)}
      .cf-room .cf-custom .cf-choices button{min-height:54px}
      .cf-room .cf-custom small{display:block;font:12px system-ui;margin-top:2px}
      .cf-room .cf-custom button:is(:hover,:focus-visible){outline:2px solid #ffe1ad;outline-offset:1px}
      .cf-room .cf-custom button[aria-pressed=true],.cf-room .cf-custom footer button:last-child{color:#231609!important;background:#ffcd8a;border-color:#ffdbac}
      @media(max-width:400px){.cf-room .cf-custom .cf-roots{grid-template-columns:repeat(5,1fr)}}
      .cf-grip{pointer-events:none;display:flex;align-items:center;justify-content:space-evenly;width:clamp(178px,19vw,256px);margin-top:12px;padding:9px;background:linear-gradient(120deg,#131e20ed,#201911c9);border-radius:17px;border:1px solid #ffdb9947;gap:4px}
      .cf-grip div{text-align:center}.cf-grip strong{display:block;font:clamp(18px,2vw,29px) Georgia,serif;color:#ffd196}
      .cf-grip small{display:inline-block;font:14px monospace;color:#ffecd1;background:#ffe6b211;border:1px solid #ffdda53d;padding:2px 7px;border-radius:6px;margin-top:7px}
      .cf-grip svg{width:59%;max-height:18dvh}
      @media(max-width:800px){.cf-dial{right:3%}.cf-grip{align-self:end;width:167px;padding:5px}.cf-dial button{min-width:25px}.cf-banks{font-size:13px}}
      @media(max-aspect-ratio:4/5){.cf-room .cf-dial{right:3%;width:min(38vw,21dvh)}.cf-grip{width:min(40vw,175px);margin-top:5px}.cf-grip strong{font-size:15px}.cf-grip small{font-size:11px}.cf-grip svg{width:55%;max-height:12dvh}}
      @media(max-height:540px) and (orientation:landscape){.cf-dial{right:4%;top:52px;width:min(22vw,30dvh)}.cf-grip{position:absolute;right:100%;top:0;width:148px;padding:4px}.cf-grip strong{font-size:16px}.cf-grip svg{max-height:25dvh}}
      .cf-capo-frame{position:absolute;left:50%;top:50%;width:min(100vw,194dvh);height:min(100dvh,64vw);transform:translate(-50%,-50%);pointer-events:none;z-index:1}.cf-capo-frame svg{display:block;width:100%;height:100%;overflow:visible}.cf-capo-slide{transform-origin:0 0;transition:transform .34s cubic-bezier(.2,.8,.2,1),opacity .18s}.cf-capo-clamp{transform-origin:0 0;animation:cfClamp .36s ease-out}@keyframes cfClamp{0%{transform:scaleX(1.28);filter:brightness(1.22)}72%{transform:scaleX(.94)}100%{transform:scaleX(1);filter:brightness(1)}}
      .cf-capo-compact{position:fixed;bottom:12%;right:3%;z-index:3;display:flex;align-items:center;gap:3px;border-radius:20px;padding:2px 5px;background:#101b20b8;border:1px solid #f6d6b133;color:#f6d6b1}.cf-capo-compact button{min-height:30px!important;padding:0 8px!important;font-size:17px}.cf-capo-compact button:disabled{opacity:.3}.cf-capo-mark{font:600 11px monospace;letter-spacing:.6px;animation:cfCapoFlash .45s ease-out}
      @keyframes cfCapoFlash{from{color:#fff6dc;text-shadow:0 0 12px #ffaf56}to{color:#f6d6b1}}
      .cf-note-chords{display:flex;flex-wrap:wrap;gap:5px;max-height:26%;overflow:auto}.cf-note-chords button{border:1px solid #e7cda744;border-radius:7px;background:#ffffff08;font-family:monospace}.cf-note-chords button[aria-pressed=true]{background:#ffcf8a22;border-color:#ffcf8a}.cf-note-edit{display:flex;gap:4px;align-items:center;flex-wrap:wrap}.cf-note-edit input{min-width:0;flex:1;background:#ffffff0c;border:1px solid #e7cda744;border-radius:7px;color:inherit;padding:8px}
      @media(max-width:600px){.cf-capo-compact{right:2%;bottom:11%;padding:1px 3px}.cf-capo-mark{font-size:10px}}
      @media(prefers-reduced-motion:reduce){.cf-light,.cf-capo-mark,.cf-capo-clamp{animation:none}.cf-capo-slide{transition:none}}
    `}</style>
  </main>
}
