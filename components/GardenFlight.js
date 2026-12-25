'use client'
import {useEffect,useRef,useState} from 'react'
import Link from 'next/link'

const CSS=`
.rsx .flight{position:absolute;inset:0;isolation:isolate;background:#344438;color:#fffbea;user-select:none;-webkit-user-select:none;touch-action:none;--edge:clamp(14px,3vw,40px);--bottom:max(20px,env(safe-area-inset-bottom));--top:max(16px,env(safe-area-inset-top));--glass:#112b28d6}
.rsx .flight canvas{touch-action:none;cursor:default;z-index:-2}
.flight:before{content:'';position:absolute;inset:0;z-index:-1;pointer-events:none;background:linear-gradient(180deg,#101f2466,transparent 22%,transparent 72%,#071e2470)}
.flight.menu:before{background:linear-gradient(90deg,#071919c9,transparent 65%),linear-gradient(0deg,#081c2380,transparent 25%,transparent 85%,#071e2340)}
.flight button,.flight a{border:0;cursor:pointer;color:inherit;background:none;line-height:1.5;letter-spacing:.05em;font-family:inherit;touch-action:manipulation;text-decoration:none;-webkit-tap-highlight-color:transparent}
.flight button:disabled{opacity:.47;cursor:default}
.flight button:active{filter:brightness(.86)}
.flight .fnav,.flight .fhead,.flight .fhands{display:flex;position:absolute;justify-content:space-between;align-items:center;left:var(--edge);right:var(--edge);top:var(--top);pointer-events:none}
.flight .fnav>*,.flight .fhead button,.flight .fhands>*{pointer-events:auto}
.flight .fnav>a,.rsx .flight .garden-mode,.flight .panel,.flight .flightKey{border:1px solid #fff6db50;background:var(--glass);backdrop-filter:blur(8px);box-shadow:0 3px 18px #10131115;border-radius:24px}
.flight .fnav>a,.flight .panel{display:inline-flex;align-items:center;padding:9px 16px;gap:10px;font-size:14px}
.rsx .flight .garden-mode{position:absolute;left:50%;transform:translateX(-50%);gap:24px;padding:6px 23px;white-space:nowrap}
.rsx .flight .garden-mode button{font-size:15px;color:#fff8e2;letter-spacing:.1em}
.rsx .flight .garden-mode button[aria-pressed=true],.rsx .flight .garden-mode button:hover{color:#ffe099}
.flight .fintro{position:absolute;top:48%;left:7%;transform:translateY(-50%);text-shadow:0 2px 9px #0d161b66}
.flight .fsmall{font:600 11px/1.6 Georgia,serif;letter-spacing:.24em;color:#ffe09b}
.flight h2,.flight h3,.flight p{margin:0}
.flight h2{font:700 clamp(42px,5.5vw,78px)/1.32 "Songti TC","Noto Serif CJK SC",serif;letter-spacing:.1em;margin:8px 0 15px;color:#fff9e9}
.flight h3{font-size:26px;letter-spacing:.08em;margin:6px 0 10px}
.flight p{font-size:15px;line-height:1.85;letter-spacing:.045em}
.flight .factions{display:flex;align-items:center;justify-content:flex-start;gap:11px;margin-top:22px;flex-wrap:wrap}
.flight .primary,.flight .secondary{border-radius:34px;display:inline-flex;align-items:center;justify-content:center;gap:10px;font-weight:600;font-size:15px;min-height:46px;padding:11px 21px}
.flight .primary{color:#2e2518;background:#ffe29b}
.flight .secondary{border:1px solid #fff6da8c;background:var(--glass);color:#fff8de}
.flight .note{font-size:12px;line-height:1.6;opacity:.84;margin-top:14px}
.flight .fover{position:absolute;inset:0;z-index:7;background:#10242699;display:flex;justify-content:center;align-items:center;backdrop-filter:blur(7px);padding:16px}
.flight .sheet{width:min(510px,100%);max-height:100%;background:#12302ff5;padding:clamp(18px,3.1vw,32px);border-radius:20px;border:1px solid #fae5ba47;overflow:auto;overscroll-behavior:contain;touch-action:pan-y;box-shadow:0 16px 48px #091e2740}
.flight .sheet p{font-size:14px}
.flight .sheet .note{font-size:12px;color:#fff5dc}
.flight .sheet .factions{margin-top:16px}
.flight .sheet .factions button{font-size:14px;min-height:40px;padding:9px 18px}
.flight .fclose{float:right;font:22px/1 sans-serif;border:1px solid #fff4;border-radius:50%;width:34px;height:34px}
.flight .slots{display:grid;grid-template-columns:repeat(2,1fr);gap:10px;margin:16px 0}
.flight .slot{position:relative;aspect-ratio:1.88;overflow:hidden;border-radius:9px;background:#0a2221;border:1px dashed #bccfc15e}
.flight .slot.full{border-style:solid}
.flight .slot img{width:100%;height:100%;object-fit:cover}
.flight .slot>.add{display:flex;align-items:center;justify-content:center;position:absolute;inset:0;font-size:14px;width:100%;color:#f8ebc8}
.flight .slot.full>.add{background:linear-gradient(0deg,#0008,transparent 58%);align-items:end;justify-content:start;padding:8px}
.flight .slot .del{position:absolute;right:5px;top:5px;background:#102c2cdc;width:30px;height:30px;border-radius:50%;font:18px/1 sans-serif}
.flight .photoType{display:flex;align-items:center;gap:7px;margin:12px 0;font-size:14px}
.flight .photoType input{width:17px;height:17px;accent-color:#dfb855}
.flight .warn{color:#ffd17e;font-size:13px;margin-top:8px}
.flight .fhead{font-family:system-ui,sans-serif}
.flight .fhead b{color:#ffe29b;font-size:15px}
.flight .fhead .panel{font-size:13px;padding:8px 13px}
.flight .fhead button{height:39px;min-width:39px;justify-content:center}
.flight .fhelp{position:absolute;left:50%;transform:translateX(-50%);top:calc(var(--top) + 55px);white-space:nowrap;font-size:13px;padding:7px 14px;color:#ffe6a2;pointer-events:none}
.flight .fhands{top:auto;bottom:var(--bottom);align-items:flex-end}
.flight .stick{position:relative;display:flex;align-items:center;justify-content:center;border-radius:50%;width:116px;height:116px;background:#0b211e50;border:1px solid #fffa;box-shadow:inset 0 0 28px #03121544;touch-action:none}
.flight .stick i{display:block;border-radius:50%;width:45px;height:45px;background:#fffb;border:2px solid #fff;box-shadow:0 4px 10px #1114;pointer-events:none}
.flight .firepad{display:flex;gap:12px;align-items:flex-end}
.flight .flightKey{display:flex;align-items:center;justify-content:center;touch-action:none;border-radius:50%;width:66px;height:66px;font-weight:600;background:#102c2ca3;font-size:15px}
.flight .flightKey.shot{width:86px;height:86px;background:#ffdd8de8;border:2px solid #fff5cb;color:#392b1d;font-size:18px}
.flight .flightKey.held{background:#ec7848;color:white;transform:scale(.95)}
.flight .faim,.flight .flock{position:absolute;pointer-events:none;left:0;top:0;will-change:transform}
.flight .faim{border-radius:50%;width:30px;height:30px;border:1.7px solid #fff;box-shadow:0 1px 4px #0006,inset 0 1px 4px #0004}
.flight .faim:after{content:'';position:absolute;inset:11px;background:#fff;border-radius:50%;box-shadow:0 0 3px #0008}
.flight .flock{width:40px;height:40px;border:2px dashed #ffda65;filter:drop-shadow(0 1px 2px #0006);border-radius:50%}
.flight .flock span{position:absolute;bottom:calc(100% + 5px);left:50%;transform:translateX(-50%);white-space:nowrap;font:600 12px/1.3 system-ui;color:white;background:#142a2bba;border-radius:5px;padding:2px 5px}
.flight .flock.off{border:0;width:24px;height:24px}
.flight .flock.off:before{content:'';position:absolute;inset:0;background:#ffe083;clip-path:polygon(0 0,100% 50%,0 100%,23% 50%);transform:rotate(var(--angle))}
.flight .fcurrent{display:inline-block;padding:4px 11px;background:#123333b8;border-radius:14px;font-size:12px;margin-top:10px}
@media(max-width:700px){
 .rsx .flight .garden-mode{gap:12px;padding:5px 12px}.rsx .flight .garden-mode button{font-size:14px;letter-spacing:0}
 .flight .fnav>a{font-size:13px;padding:10px}
 .flight .fhead .panel{font-size:12px;gap:5px;padding:8px 10px}
 .flight .fhead b{font-size:13px}
 .flight .stick{width:100px;height:100px}.flight .flightKey{width:60px;height:60px;font-size:14px}.flight .flightKey.shot{width:76px;height:76px}
}
@media(max-aspect-ratio:1/1){
 .flight.menu:before{background:linear-gradient(180deg,#0d1a208a,#0c2026ab 36%,transparent 58%,transparent 73%,#0a1c23a8)}
 .flight .fintro{top:15%;left:0;width:100%;transform:none;text-align:center}
 .flight .fintro h2{margin:4px 0;font-size:42px}
 .flight .fintro .factions{justify-content:center;margin-top:14px}
 .flight .fintro p{font-size:14px}
 .flight .fintro .note{font-size:12px;margin-top:8px;text-shadow:0 1px 4px #001714;opacity:1}
}
@media(max-height:550px) and (orientation:landscape){
 .rsx .flight{--top:7px;--bottom:10px}
 .flight .fintro{top:47%;left:5%}.flight .fintro h2{font-size:34px;margin:1px 0 4px}
 .flight .fintro p{font-size:13px;line-height:1.55}.flight .fintro .note{display:none}
 .flight .fintro .factions{margin-top:10px}.flight .primary,.flight .secondary{min-height:38px;padding:7px 14px;font-size:14px}
 .flight .stick{width:86px;height:86px}.flight .flightKey{width:54px;height:54px;font-size:13px}.flight .flightKey.shot{width:66px;height:66px}
 .flight .fhelp{top:52px;font-size:12px}
}
@media(max-width:355px){.rsx .flight .garden-mode{gap:6px;padding-inline:8px}.flight .fnav>a{padding:8px}.flight .fintro .note{display:none}.flight .fhead .panel{padding:7px;font-size:11px}}
`

const labels=['正面','右側','背面','左側']
async function readRoomImage(file){
  if(!/^(image\/(jpe?g|png|webp|avif|heic|heif))$/i.test(file.type)||file.size>25*1024*1024)throw Error()
  const url=URL.createObjectURL(file)
  try{
    const img=new Image()
    img.src=url
    await img.decode()
    const ratio=img.naturalWidth/img.naturalHeight
    const factor=Math.min(1,(ratio>1.92?3072:1792)/Math.max(img.naturalWidth,img.naturalHeight))
    const c=document.createElement('canvas')
    c.width=Math.max(1,Math.round(img.naturalWidth*factor))
    c.height=Math.max(1,Math.round(img.naturalHeight*factor))
    const ctx=c.getContext('2d',{alpha:false})
    ctx.drawImage(img,0,0,c.width,c.height)
    const src=c.toDataURL('image/jpeg',.9)
    if(!src.startsWith('data:image/'))throw Error()
    c.width=c.height=1
    return {src,ratio}
  }finally{URL.revokeObjectURL(url)}
}

function RoomSetup({room,close,apply}){
  const [slots,setSlots]=useState(room?.slots||[null,null,null,null])
  const [pano,setPano]=useState(!!room?.pano)
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  const picker=useRef(null),target=useRef(-1)
  const count=slots.filter(Boolean).length
  function choose(i){
    if(busy)return
    target.current=i
    picker.current.multiple=i===-1
    picker.current.click()
  }
  async function load(e){
    const files=Array.from(e.target.files)
    e.target.value=''
    if(!files.length)return
    const i=target.current
    setBusy(true);setError('')
    const next=slots.slice()
    const indexes=i>=0?[i]:[0,1,2,3].filter(k=>!next[k])
    let failed=0
    for(let j=0;j<Math.min(indexes.length,files.length);j++){
      try{next[indexes[j]]=await readRoomImage(files[j])}catch{failed++}
    }
    if(failed)setError('有照片未能讀取。請使用 25 MB 以內的 JPG、PNG 或 WebP。')
    else if(files.length>indexes.length)setError('最多放四張照片，已按空位數量匯入。')
    setSlots(next);setBusy(false)
    if(next.filter(Boolean).length!==1)setPano(false)
  }
  function remove(i){
    setPano(false);setError('');setSlots(slots.map((a,k)=>k===i?null:a))
  }
  return <div className="fover"><section className="sheet" role="dialog" aria-modal="true" aria-label="我的房間">
    <button className="fclose" onClick={close} aria-label="關閉">×</button>
    <div className="fsmall">ROOM　/　01</div><h3>把房間變成飛行場</h3>
    <p>站在房間中央，手機橫拿，順時針每轉 90° 拍一張。建議使用廣角，盡量把地板也拍進來。</p>
    <input ref={picker} type="file" multiple hidden accept="image/jpeg,image/png,image/webp,image/avif,image/heic,image/heif" onChange={load}/>
    <div className="slots">{slots.map((slot,i)=><div key={i} className={'slot'+(slot?' full':'')}>
      {slot&&<img alt={labels[i]} src={slot.src}/>}
      <button className="add" disabled={busy} onClick={()=>choose(i)}>{slot?'':'＋ '}{labels[i]}</button>
      {slot&&<button disabled={busy} className="del" aria-label={'移除'+labels[i]} onClick={()=>remove(i)}>×</button>}
    </div>)}</div>
    {count===1&&<label className="photoType"><input type="checkbox" checked={pano} onChange={e=>setPano(e.target.checked)}/>這是一張 360° 全景照（2:1）</label>}
    <p className="note">照片只在本機處理，重新整理後清除。空位會沿用其他方向的照片。照片環景不含家具碰撞。</p>
    {error&&<p className="warn" role="alert">{error}</p>}
    <div className="factions">
      {count<4&&<button className="secondary" disabled={busy} onClick={()=>choose(-1)}>{busy?'讀取中…':'選取照片'}</button>}
      <button className="primary" disabled={busy||!count} onClick={()=>apply({slots,pano})}>使用房間</button>
      {(room||count>0)&&<button disabled={busy} onClick={()=>apply(null)}>還原示範</button>}
    </div>
  </section></div>
}

export default function GardenFlight({modeSwitch,gameSwitch,room,setRoom}){
  const canvas=useRef(null),game=useRef(null),aim=useRef(null),lock=useRef(null),stick=useRef(null)
  const [hud,setHud]=useState({phase:'loading'})
  const [setup,setSetup]=useState(false),[retry,setRetry]=useState(0)
  const {phase,hits,lives,seconds,wave,alert}=hud
  const playing=phase==='run',menu=['intro','loading','error'].includes(phase)
  useEffect(()=>{
    let gone=false
    setHud({phase:'loading'})
    import('./roomFlight').then(({startFlight})=>{
      if(gone)return
      const api=startFlight(canvas.current,room,setHud,aim.current,lock.current)
      game.current=api
    }).catch(e=>{console.error(e);if(!gone)setHud({phase:'error'})})
    return ()=>{gone=true;game.current?.dispose();game.current=null}
  },[room,retry])
  useEffect(()=>{
    game.current?.editing(setup)
    function escape(e){if(e.key==='Escape')setSetup(false)}
    if(setup)window.addEventListener('keydown',escape)
    return ()=>window.removeEventListener('keydown',escape)
  },[setup,phase])
  function action(key,label){
    const up=e=>{game.current?.press(key,false,e.pointerId);e.currentTarget.classList.remove('held')}
    return <button className={'flightKey '+key} onPointerDown={e=>{
      e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);e.currentTarget.classList.add('held')
      game.current?.press(key,true,e.pointerId)
    }} onPointerUp={up} onPointerCancel={up} onLostPointerCapture={up} onContextMenu={e=>e.preventDefault()}>{label}</button>
  }
  function move(e){
    if(!e.currentTarget.hasPointerCapture(e.pointerId))return
    const rect=e.currentTarget.getBoundingClientRect()
    const x=e.clientX-rect.x-rect.width/2,y=e.clientY-rect.y-rect.height/2,r=rect.width*.31
    const m=Math.max(r,Math.hypot(x,y))
    stick.current.style.transform='translate('+x*r/m+'px,'+y*r/m+'px)'
    game.current?.move(x/m,-y/m)
  }
  function release(){if(stick.current)stick.current.style.transform='';game.current?.move(0,0)}
  return <div className={'flight'+(menu?' menu':'')}>
    <style>{CSS}</style>
    <canvas ref={canvas} aria-label="袖珍空戰，駕駛紅色螺旋槳飛機護送玩具火車"/>
    <div ref={aim} className="faim" hidden={!playing}/><div className="flock" ref={lock} hidden={!playing}><span/></div>
    {menu&&<>
      <div className="fnav"><Link href="/residency">← 駐地</Link>{modeSwitch}</div>
      <div className="fintro"><div className="fsmall">CRADLE　/　趣界　02</div>
        <h2>袖珍空戰</h2>
        <p>小火車要出發了。<br/>駕駛紅色飛機，攔下六波藍翼突襲。</p>
        <div className="factions">
          {phase==='error'?<button className="primary" onClick={()=>setRetry(n=>n+1)}>重新載入</button>:<button className="primary" disabled={phase!=='intro'} onClick={()=>game.current?.start()}>{phase==='loading'?'準備中…':'起飛　↗'}</button>}
          <button className="secondary" onClick={()=>setSetup(true)}>＋ 我的房間</button>
        </div>
        {phase==='error'?<p className="warn">場景未載入，請檢查照片或 WebGL 2 支援。</p>:<p className="note">左手操縱方向，右手追擊、開火<br/>鍵盤 WASD 飛行，按住 F 追擊，空格開火</p>}
        {room&&<span className="fcurrent">我的房間　·　{room.pano?'360° 全景':room.slots.filter(Boolean).length+' 張照片'}</span>}
      </div>
      {gameSwitch}
    </>}
    {playing&&<>
      <div className="fhead">
        <div className="panel">攔截 <b>{hits}/6</b>　火車 <b>{'♥'.repeat(lives)}{'♡'.repeat(3-lives)}</b></div>
        <div className="panel">第 {wave} 波 <b>{seconds}s</b></div>
        <button className="panel" onClick={()=>game.current?.pause()} aria-label="暫停">Ⅱ</button>
      </div>
      {alert&&<div className="panel fhelp" role="status">{alert}</div>}
      <div className="fhands">
        <div className="stick" aria-label="飛行搖桿" onPointerDown={e=>{e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);move(e)}} onPointerMove={move} onPointerUp={release} onPointerCancel={release} onLostPointerCapture={release}><i ref={stick}/></div>
        <div className="firepad">{action('pursue','追擊')}{action('shot','開火')}</div>
      </div>
    </>}
    {['pause','win','lose'].includes(phase)&&<div className="fover"><section className="sheet">
      <div className="fsmall">袖珍空戰　/　{hits} 架攔截</div>
      <h3>{phase==='pause'?'暫停飛行':phase==='win'?'小火車平安到站':'護送失敗'}</h3>
      <p>{phase==='pause'?'在藍機俯衝前擊中它三次。按住追擊自動跟飛，再按住開火。手動轉向時，瞄準藍機前方。':'攔截 '+hits+' 架，火車還有 '+lives+' 顆心。'}</p>
      <div className="factions"><button className="primary" onClick={()=>game.current?.start()}>{phase==='pause'?'繼續飛行':'再飛一次'}</button>
        <button className="secondary" onClick={()=>game.current?.home()}>回到機庫</button></div>
    </section></div>}
    {setup&&<RoomSetup room={room} close={()=>setSetup(false)} apply={r=>{setSetup(false);setRoom(r)}}/>}
  </div>
}
