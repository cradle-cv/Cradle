'use client'
import {useCallback,useEffect,useRef,useState} from 'react'
import ResidencyExitButton from '@/components/ResidencyExitButton'
import {CampPianoAudio,SAMPLE_COUNT} from './campPianoAudio'
import {PIANO_MAP,KEY_HINTS,pianoName,blackKey,detectPianoChord,PIANO_EXERCISES} from './campPianoKeys'

const initialStatus={loaded:0,total:SAMPLE_COUNT,loading:true,failed:false,state:'suspended'}
const typingTarget=e=>e.isComposing||e.ctrlKey||e.metaKey||e.altKey||e.target?.isContentEditable||e.target?.closest?.('input,select,textarea,dialog[open]')
const blurButton=e=>e.currentTarget.blur()
export default function CampfirePiano(){
  const audio=useRef(null), inputs=useRef(new Map()), pedals=useRef(new Set()), octaveRef=useRef(0), velocityRef=useRef(.82)
  const midiAccess=useRef(null), midiPorts=useRef(new Set()), alive=useRef(false)
  const [status,setStatus]=useState(initialStatus),[held,setHeld]=useState([]),[pedal,setPedal]=useState(false)
  const [octave,setOctave]=useState(0),[volume,setVolume]=useState(.75),[touch,setTouch]=useState(.82),[room,setRoom]=useState(.10)
  const [settings,setSettings]=useState(false),[hints,setHints]=useState(true),[exercise,setExercise]=useState(-1),[step,setStep]=useState(0)
  const [midi,setMidi]=useState('MIDI'),[midiMessage,setMidiMessage]=useState('')
  const refresh=useCallback(()=>setHeld([...new Set(inputs.current.values())].sort((a,b)=>a-b)),[])
  const ensureAudio=useCallback(()=>{
    if(audio.current)return audio.current
    try{
      const engine=new CampPianoAudio(setStatus)
      audio.current=engine
      engine.load()
      return engine
    }catch{setStatus({...initialStatus,loading:false,failed:true,unsupported:true});return null}
  },[])
  const play=useCallback((id,note,velocity=velocityRef.current)=>{
    if(inputs.current.has(id)||note<21||note>108)return
    const engine=ensureAudio()
    if(!engine)return
    inputs.current.set(id,note);refresh()
    engine.press(id,note,velocity)
  },[ensureAudio,refresh])
  const release=useCallback(id=>{
    if(!inputs.current.has(id))return
    inputs.current.delete(id);audio.current?.release(id);refresh()
  },[refresh])
  const pedalSource=useCallback((id,down)=>{
    if(down)pedals.current.add(id);else pedals.current.delete(id)
    const value=pedals.current.size>0
    if(value){const engine=ensureAudio();engine?.resume()}
    audio.current?.setPedal(value);setPedal(value)
  },[ensureAudio])
  const reset=useCallback(()=>{
    audio.current?.panic();inputs.current.clear();pedals.current.clear();refresh();setPedal(false)
  },[refresh])
  const moveOctave=useCallback(delta=>{
    const n=Math.max(-2,Math.min(3,octaveRef.current+delta))
    if(n===octaveRef.current)return
    reset();octaveRef.current=n;setOctave(n)
  },[reset])
  useEffect(()=>{
    alive.current=true;ensureAudio()
    return ()=>{
      alive.current=false
      const access=midiAccess.current
      if(access)access.onstatechange=null
      for(const port of midiPorts.current)port.onmidimessage=null
      midiPorts.current.clear();midiAccess.current=null
      audio.current?.dispose();audio.current=null
      inputs.current.clear();pedals.current.clear()
    }
  },[ensureAudio])
  useEffect(()=>{audio.current?.setVolume(volume)},[volume])
  useEffect(()=>{velocityRef.current=touch},[touch])
  useEffect(()=>{audio.current?.setReverb(room)},[room])
  useEffect(()=>{
    const down=e=>{
      if(typingTarget(e))return
      if(e.code==='Escape'){reset();return}
      if(e.code==='ArrowLeft'||e.code==='ArrowRight'){
        e.preventDefault();if(!e.repeat)moveOctave(e.code==='ArrowRight'?1:-1);return
      }
      if(e.code==='ShiftLeft'||e.code==='ShiftRight'){
        e.preventDefault();if(!e.repeat)pedalSource(e.code,true);return
      }
      if(!(e.code in PIANO_MAP))return
      // Don't steal Space/Enter from keyboard-focused controls.
      if((e.code==='Space'||e.code==='Enter')&&e.target?.closest?.('button,a')&&e.target.matches?.(':focus-visible'))return
      e.preventDefault()
      if(!e.repeat)play('key:'+e.code,PIANO_MAP[e.code]+12*octaveRef.current)
    }
    const up=e=>{
      if(e.code==='ShiftLeft'||e.code==='ShiftRight'){pedalSource(e.code,false);return}
      if(e.code in PIANO_MAP){if(inputs.current.has('key:'+e.code))e.preventDefault();release('key:'+e.code)}
    }
    const hidden=()=>{if(document.hidden)reset()}
    window.addEventListener('keydown',down);window.addEventListener('keyup',up);window.addEventListener('blur',reset)
    document.addEventListener('visibilitychange',hidden)
    return ()=>{
      window.removeEventListener('keydown',down);window.removeEventListener('keyup',up)
      window.removeEventListener('blur',reset);document.removeEventListener('visibilitychange',hidden)
    }
  },[play,release,pedalSource,moveOctave,reset])
  async function connectMidi(e){
    blurButton(e);ensureAudio()?.resume()
    if(!navigator.requestMIDIAccess){setMidiMessage('当前浏览器不支持 Web MIDI，可使用电脑键盘。');return}
    try{
      const access=await navigator.requestMIDIAccess({sysex:false})
      if(!alive.current)return
      midiAccess.current=access
      function bind(){
        const current=new Set(access.inputs.values())
        for(const port of midiPorts.current)if(!current.has(port)){
          port.onmidimessage=null
          for(const id of [...inputs.current.keys()])if(id.startsWith('midi:'+port.id+':'))release(id)
          for(const id of [...pedals.current])if(id.startsWith('midi-pedal:'+port.id+':'))pedalSource(id,false)
        }
        midiPorts.current=current
        for(const port of current){
          port.onmidimessage=event=>{
            const [byte,n,v]=event.data, kind=byte&0xf0, channel=byte&15
            const id='midi:'+port.id+':'+channel+':'+n
            if(kind===0x90&&v>0){release(id);play(id,n,v/127)}
            else if(kind===0x80||(kind===0x90&&v===0))release(id)
            else if(kind===0xb0&&n===64)pedalSource('midi-pedal:'+port.id+':'+channel,v>=64)
            else if(kind===0xb0&&(n===120||n===123))reset()
          }
        }
        setMidi(current.size?('MIDI '+current.size):'MIDI')
        setMidiMessage(current.size?'已连接 '+[...current].map(p=>p.name||'键盘').join('、'):'未检测到 MIDI 键盘，连接后会自动识别。')
      }
      access.onstatechange=bind;bind()
    }catch{if(alive.current)setMidiMessage('MIDI 连接未获许可，可继续使用电脑键盘。')}
  }
  const offset=octave*12
  const white=Array.from({length:25},(_,i)=>48+i).filter(n=>!blackKey(n))
  const black=Array.from({length:25},(_,i)=>48+i).filter(blackKey)
  const ex=PIANO_EXERCISES[exercise],goal=ex?.steps[step]
  const target=goal?.[1]?.map(n=>n+offset)||[]
  const chord=detectPianoChord(held)
  function key(n,isBlack){
    const midiNote=n+offset,active=held.includes(midiNote),aim=target.includes(midiNote)
    const style=isBlack?{left:((white.filter(v=>v<n).length)/white.length*100)+'%'}:undefined
    return <button key={n} type="button" className={'np-key '+(isBlack?'np-black':'np-white')} style={style}
      data-down={active} data-target={aim} data-middle={midiNote===60} aria-label={pianoName(midiNote)+' '+(KEY_HINTS[n]||'')} aria-pressed={active}
      onPointerDown={e=>{if(e.pointerType==='mouse'&&e.button!==0)return;e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);play('pointer:'+e.pointerId,midiNote)}}
      onPointerUp={e=>release('pointer:'+e.pointerId)} onPointerCancel={e=>release('pointer:'+e.pointerId)} onLostPointerCapture={e=>release('pointer:'+e.pointerId)}
      onContextMenu={e=>e.preventDefault()} onKeyDown={e=>{if(e.code==='Space'||e.code==='Enter'){e.preventDefault();e.stopPropagation();if(!e.repeat)play('focus:'+n,midiNote)}}}
      onKeyUp={e=>{if(e.code==='Space'||e.code==='Enter'){e.preventDefault();e.stopPropagation();release('focus:'+n)}}} onBlur={()=>release('focus:'+n)}>
      {hints&&<><span className="np-key-code">{KEY_HINTS[n]}</span><span className="np-key-note">{pianoName(midiNote)}</span></>}
    </button>
  }
  return <main className="np-room">
    <div className="np-photo" aria-hidden="true"/>
    <ResidencyExitButton theme="dark"/>
    <div className="np-heading">夜琴 <span>NOCTURNE</span></div>
    <div className="np-actions">
      <button onClick={e=>{blurButton(e);setHints(v=>!v)}} aria-pressed={hints}>键位</button>
      <button onClick={e=>{blurButton(e);setExercise(v=>v<0?0:-1);setStep(0)}} aria-expanded={exercise>=0}>练习</button>
      <button onClick={connectMidi}>{midi}</button>
      <button onClick={e=>{blurButton(e);setSettings(v=>!v)}} aria-expanded={settings}>音色</button>
    </div>
    <section className="np-side">
      <div className="np-voice">Yamaha C5 <span>· 原声三角钢琴</span></div>
      <div role="status" className="np-status">{status.unsupported?'浏览器不支持 Web Audio':status.loading?('音源加载 '+status.loaded+'/'+status.total):status.failed?('部分采样未加载 '+status.loaded+'/'+status.total):'原声采样就绪'}</div>
      {status.failed&&!status.unsupported&&<button className="np-textbtn" onClick={e=>{blurButton(e);audio.current?.load()}}>重试音源</button>}
      {midiMessage&&<div className="np-status">{midiMessage}</div>}
      {settings&&<div className="np-settings">
        <label>琴声音量 <input type="range" min="0" max="1" step=".01" value={volume} onChange={e=>setVolume(+e.target.value)} onPointerUp={e=>e.target.blur()}/><small>{Math.round(volume*100)}%</small></label>
        <label>触键力度 <input type="range" min=".2" max="1" step=".01" value={touch} onChange={e=>setTouch(+e.target.value)} onPointerUp={e=>e.target.blur()}/><small>{Math.round(touch*100)}%</small></label>
        <label>空间混响 <input type="range" min="0" max=".40" step=".01" value={room} onChange={e=>setRoom(+e.target.value)} onPointerUp={e=>e.target.blur()}/><small>{Math.round(room*100)}%</small></label>
        <a href="/audio/piano/README.txt" target="_blank" rel="noreferrer">Salamander Grand Piano · 音源署名</a>
      </div>}
      {ex&&<div className="np-exercise">
        <select aria-label="钢琴练习" value={exercise} onChange={e=>{setExercise(+e.target.value);setStep(0);e.target.blur()}}>{PIANO_EXERCISES.map((v,i)=><option key={i} value={i}>{v.name}</option>)}</select>
        <div className="np-progression">{ex.steps.map((v,i)=><button key={i} aria-pressed={i===step} onClick={e=>{blurButton(e);setStep(i)}}>{v[0]}</button>)}</div>
        <p>练习 {target.map(pianoName).join(' · ')}{goal[2]?'　右手 '+goal[2]+' 指':''}</p>
        <button className="np-textbtn" onClick={e=>{blurButton(e);setStep(s=>(s+1)%ex.steps.length)}}>下一组 →</button>
      </div>}
      <div className="np-recognition" aria-live="off">{chord|| (held.length===1?pianoName(held[0]):held.length>1?'':'')}</div>
      {held.length>1&&<div className="np-notes">{held.map(pianoName).join('　')}</div>}
    </section>
    <section className="np-deck" aria-label="虚拟钢琴">
      <div className="np-rail">
        <div className="np-octave"><button disabled={octave===-2} onClick={e=>{blurButton(e);moveOctave(-1)}} aria-label="降低八度">‹</button><span>SPACE · {pianoName(60+offset)}</span><button disabled={octave===3} onClick={e=>{blurButton(e);moveOctave(1)}} aria-label="升高八度">›</button><button className="np-zero" onClick={e=>{blurButton(e);moveOctave(-octave)}} aria-label="回到中央C">归中</button></div>
        <button className="np-pedal" aria-pressed={pedal} onClick={e=>{blurButton(e);pedalSource('latch',!pedals.current.has('latch'))}}>延音 <span>SHIFT</span><i/></button>
      </div>
      <div className="np-keys" style={{'--white-count':white.length}}>
        <div className="np-whites">{white.map(n=>key(n,false))}</div>
        {black.map(n=>key(n,true))}
      </div>
      <div className="np-foot"><span>左手　A S D F · SPACE　右手　J K L ; '</span><span>← / → 八度　·　SHIFT 延音　·　ESC 止音</span></div>
    </section>
    <style>{`
      .np-room{position:fixed;inset:0;isolation:isolate;overflow:hidden;background:#080f17;color:#eddac4;font-family:Georgia,"Noto Serif SC",serif}
      .np-room *{box-sizing:border-box}.np-room button,.np-room select{font:inherit;color:inherit;cursor:pointer}
      .np-photo{position:absolute;inset:0;background:linear-gradient(0deg,#080b10e8 0%,#080b1050 29%,transparent 56%),url('/piano-night.webp') center center/cover no-repeat;z-index:-1}
      .np-heading{position:absolute;top:26px;left:50%;transform:translateX(-50%);font-size:16px;letter-spacing:.35em;color:#e8d2b9b8;white-space:nowrap}
      .np-heading span{font:10px system-ui;letter-spacing:.25em;margin-left:9px;color:#c4b6a1a0}
      .np-actions{position:absolute;right:3%;top:15px;display:flex;gap:4px;align-items:center;padding:3px 6px;background:#08111880;border:1px solid #ddc29a26;border-radius:25px}
      .np-actions button,.np-textbtn{background:transparent;border:0;padding:8px 12px;font-size:13px;color:#eadbc5ae}
      .np-room button:disabled{opacity:.28;cursor:default}
      .np-room button:hover,.np-room button[aria-pressed=true],.np-room button[aria-expanded=true]{color:#f9c58b}
      .np-room button:focus-visible,.np-room select:focus-visible{outline:2px solid #eccda1;outline-offset:3px}
      .np-side{position:absolute;top:13%;right:5%;width:min(31vw,390px);text-align:right;text-shadow:0 2px 8px #000}
      .np-voice{font-size:clamp(15px,1.5vw,23px);color:#e9d5bcca;letter-spacing:.035em}
      .np-voice span{font-size:12px;color:#e9d5bc8b}.np-status{font:11px/1.8 system-ui;color:#d9cfbb9a;margin-top:4px}
      .np-recognition{font-size:clamp(38px,5vw,80px);line-height:1.05;font-weight:400;min-height:1.1em;margin-top:14px;color:#e7c99db8}
      .np-notes{font:13px system-ui;color:#e6d4b8a0;margin-top:6px}
      .np-settings,.np-exercise{margin-top:10px;padding:11px 12px;background:#0b131ac4;border:1px solid #d6c09a24;border-radius:12px;text-align:left;backdrop-filter:blur(10px)}
      .np-settings label{display:grid;grid-template-columns:62px 1fr 35px;gap:5px;align-items:center;font-size:12px;min-height:30px}
      .np-settings input{width:100%;min-width:0;accent-color:#b7a17b}.np-settings small{opacity:.65;text-align:right;font-family:monospace}
      .np-settings a{display:block;color:#d6c9b27a;text-decoration:underline;font:10px system-ui;margin-top:7px}
      .np-room .np-exercise select,.np-room .np-exercise select option{background-color:#141d25!important;color:#f4e3ca!important;-webkit-text-fill-color:#f4e3ca!important;color-scheme:dark}
      .np-exercise select{width:100%;padding:6px;border:1px solid #c4b18d40;border-radius:7px}
      .np-progression{display:flex;flex-wrap:wrap;gap:5px;margin:8px 0}
      .np-progression button{flex:1;min-width:36px;font:15px Georgia;padding:6px 4px;border:1px solid #dac6a32c;background:#ffffff08;border-radius:5px}
      .np-progression button[aria-pressed=true]{border-color:#d6b480b8;background:#d5b18420}
      .np-exercise p{font:12px system-ui;color:#d6c4aaae;margin:5px 0}
      .np-exercise .np-textbtn{padding:3px 0}
      .np-deck{position:absolute;left:50%;bottom:3.6%;transform:translateX(-50%);width:min(91vw,1040px);user-select:none}
      .np-rail{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:7px 15px;border-radius:12px 12px 0 0;background:linear-gradient(#2d231c,#191614);box-shadow:0 -3px 16px #0004;border:1px solid #6a514034;border-bottom:0}
      .np-octave{display:flex;align-items:center;gap:7px;color:#d8c6aba8}.np-octave button,.np-pedal{border:1px solid #e2c39b36;background:#0a1015a0;border-radius:20px;padding:3px 9px;min-height:30px}
      .np-octave span{font:11px system-ui;letter-spacing:.08em;min-width:92px;text-align:center}.np-octave button{font-size:19px;line-height:1}.np-octave .np-zero{font-size:11px;opacity:.65}
      .np-pedal{font-size:13px;display:flex;align-items:center;gap:8px;color:#dfcdb3b0}.np-pedal span{font:10px system-ui;opacity:.5}.np-pedal i{width:7px;height:7px;border-radius:50%;background:#5f5549}
      .np-pedal[aria-pressed=true] i{background:#ffd08b;box-shadow:0 0 10px #ffc96f}
      .np-keys{position:relative;height:clamp(130px,25vh,260px);border:5px solid #1e1714;border-top:4px solid #171211;border-radius:0 0 10px 10px;background:#211b18;box-shadow:0 14px 45px #0009;touch-action:none;overflow:hidden}
      .np-whites{display:flex;width:100%;height:100%;gap:1px}
      .np-key{border:0;position:relative;padding:0;touch-action:none;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;transition:background .065s,transform .055s,box-shadow .055s;outline:none}
      .np-white{flex:1;min-width:0;height:100%;padding-bottom:13px;border-radius:0 0 5px 5px;background:linear-gradient(90deg,#bdbbb0 0%,#eee9db 8%,#f8f4e9 85%,#d5d0c3);box-shadow:inset 0 -8px 0 #bab5a6,inset 0 -11px 3px #fffcf5;color:#514940!important}
      .np-white:hover{background:linear-gradient(#e2d9c5,#f7eed9)}
      .np-white[data-down=true]{transform:scaleY(.979);transform-origin:top;background:linear-gradient(#b3a58c,#dfc99f);box-shadow:inset 0 -3px 0 #9e8c72,inset 0 4px 9px #7776}
      .np-white[data-target=true]:not([data-down=true]){background:linear-gradient(#b4bba1,#e0dfc3)}
      .np-white[data-middle=true]:after{content:'';position:absolute;bottom:60px;width:5px;height:5px;border-radius:50%;background:#a88152a0}
      .np-black{position:absolute;top:0;transform:translateX(-50%);z-index:2;width:calc(63% / var(--white-count));height:61%;border-radius:0 0 5px 5px;padding-bottom:13px;background:linear-gradient(90deg,#08090c,#383b3c 17%,#292b2e 77%,#101116);box-shadow:inset 0 -9px 0 #08090b,inset 0 -11px 0 #6b6c64,0 5px 8px #0007;color:#e9d8bf!important}
      .np-black:hover{background:linear-gradient(#2a2c30,#454545)}
      .np-black[data-down=true]{transform:translateX(-50%) scaleY(.962);transform-origin:top;background:linear-gradient(#1c1c1e,#655441);box-shadow:inset 0 -4px 0 #211c15,0 2px 3px #0007}
      .np-black[data-target=true]:not([data-down=true]){background:linear-gradient(#252f29,#566751)}
      .np-key-code{font:600 clamp(12px,1.4vw,19px) system-ui;opacity:.68;line-height:1.2;white-space:nowrap}
      .np-white[data-middle=true] .np-key-code{font-size:clamp(8px,1vw,13px);letter-spacing:0}
      .np-key-note{font:10px/1.3 system-ui;opacity:.55;margin-top:4px}.np-black .np-key-code{font-size:clamp(10px,1vw,14px)}.np-black .np-key-note{font-size:9px}
      .np-foot{display:flex;justify-content:space-between;gap:10px;margin:10px 2px 0;font:11px system-ui;color:#edddc773;letter-spacing:.055em}
      @media(max-width:900px){.np-heading{display:none}.np-side{width:min(49vw,360px)}.np-deck{width:95vw;bottom:4%}.np-key-note{font-size:9px}.np-foot{font-size:10px}}
      @media(max-width:600px){.np-photo{background-position:40% center}.np-actions{right:2%;gap:1px;top:14px}.np-actions button{padding:7px 6px;font-size:11px}.np-side{top:15%;right:4%;width:min(66vw,330px)}.np-keys{height:clamp(135px,24vh,210px)}.np-deck{bottom:3%;width:98vw}.np-rail{padding:6px}.np-white,.np-black{padding-bottom:12px}.np-key-note{display:none}.np-white[data-middle=true]:after{bottom:37px}.np-foot span:first-child{display:none}.np-key-code{font-size:10px}.np-white[data-middle=true] .np-key-code{font-size:7px}.np-black .np-key-code{font-size:10px}}
      @media(max-height:570px){.np-deck{bottom:1%}.np-side{top:13%;max-height:46%;overflow:auto}.np-keys{height:30vh;min-height:90px}.np-foot{margin:3px}.np-key-note{display:none}.np-white[data-middle=true]:after{bottom:34px}}
      @media(prefers-reduced-motion:reduce){.np-key{transition:none}}
    `}</style>
  </main>
}
