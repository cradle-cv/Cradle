'use client'
import {useEffect, useRef, useState} from 'react'
import Link from 'next/link'

const CSS = `
.rsx.fun{height:100dvh;min-height:0;background:#283b2b;isolation:isolate}
.rsx .sugar{position:absolute;inset:0;color:#fff8db;user-select:none;-webkit-user-select:none;touch-action:none;overflow:hidden;font-family:inherit;--edge:clamp(14px,3vw,44px);--base:calc(max(16px,env(safe-area-inset-bottom)) + 1.4vh)}
.rsx .sugar canvas{cursor:default;touch-action:none}
.sugar:after{content:'';position:absolute;inset:0;pointer-events:none;background:linear-gradient(180deg,#1221168c,transparent 21%,transparent 67%,#14201799),radial-gradient(ellipse at center,transparent 55%,#100d0828)}
.sugar .rail,.sugar .controls,.sugar .mission,.sugar .stamp,.sugar .intro,.sugar .notice,.sugar .veil{position:absolute;z-index:2}
.sugar button,.sugar a{touch-action:none;cursor:pointer;color:inherit;background:none;border:0;font:inherit;-webkit-tap-highlight-color:transparent;text-decoration:none;padding:0}
.sugar .rail,.sugar .controls{display:flex;align-items:center;justify-content:space-between;left:var(--edge);right:var(--edge)}
.sugar .rail{top:calc(14px + env(safe-area-inset-top,0px));font-size:15px}
.sugar .rail>a,.sugar .garden-mode,.sugar .circle,.sugar .drive,.sugar .tag{background:#15221999;border:1px solid #fff6d845;backdrop-filter:blur(9px);box-shadow:0 2px 12px #14241622;border-radius:40px}
.sugar .rail>a{padding:9px 16px}
.rsx .sugar .garden-mode{position:absolute;left:50%;transform:translateX(-50%);padding:6px 23px;gap:24px;white-space:nowrap}
.rsx .sugar .garden-mode button{color:#f8f4dd;letter-spacing:.1em;font-size:15px}
.rsx .sugar .garden-mode button[aria-pressed=true],.rsx .sugar .garden-mode button:hover{color:#ffdb85}
.sugar .circle,.sugar .drive,.sugar .tag{display:inline-flex;align-items:center;justify-content:center;gap:8px}
.sugar .circle{width:42px;height:42px}
.sugar .intro{left:7%;top:25%;text-shadow:0 2px 18px #152313c7}
.sugar .intro:before{content:'';position:absolute;inset:-60% -40%;z-index:-1;background:radial-gradient(ellipse,#12241888,transparent 71%);pointer-events:none}
.sugar .eyebrow{font:600 11px/1.5 Georgia,serif;letter-spacing:.26em;color:#ffe3a3}
.sugar .intro h2,.sugar .veil h2{font:700 clamp(38px,5vw,76px)/1.35 "Noto Serif TC","Songti TC","Noto Serif CJK SC",serif;letter-spacing:.1em;margin:7px 0 13px;color:#fff9e5}
.sugar p{margin:0;font-size:15px;line-height:1.85;letter-spacing:.06em}
.sugar .primary{display:inline-flex;align-items:center;justify-content:center;gap:18px;border-radius:40px;background:#ffe3a0;color:#362212;box-shadow:0 3px 14px #35180330;padding:13px 26px;margin-top:23px;letter-spacing:.12em;font-size:16px;font-weight:700}
.sugar button:active,.sugar button.held{transform:scale(.96);background-color:#f9dc94;color:#392819}
.sugar .guide{position:absolute;bottom:var(--base);left:0;right:0;text-align:center;font-size:13px;color:#fff6de;letter-spacing:.08em;text-shadow:0 1px 6px black;z-index:1}
.sugar .mission,.sugar .stamp{top:calc(77px + env(safe-area-inset-top,0px));font-size:15px;font-weight:600}
.sugar .mission{left:var(--edge)}
.sugar .stamp{right:var(--edge)}
.sugar .tag{padding:9px 16px}
.sugar .tag b{font:600 15px Georgia;color:#ffdf97}
.sugar .controls{bottom:var(--base)}
.sugar .controls>div{display:flex;gap:12px;align-items:center}
.sugar .drive{width:clamp(58px,7vw,80px);height:clamp(58px,7vw,80px);background:#18261888;border-color:#fff9df88;font-size:17px}
.sugar .drive.go{background:#ffe3a2;color:#422713;font-weight:700}
.sugar .drive.go.held{background:#ffbe59}
.sugar .notice{top:25%;left:50%;transform:translateX(-50%);text-align:center;white-space:nowrap}
.sugar .arrival{top:auto;bottom:var(--base);display:flex;gap:12px;align-items:center}
.sugar .arrival .primary{margin:0;padding:11px 22px}
.sugar .arrival br{display:none}
.sugar .veil{inset:0;display:flex;align-items:center;justify-content:center;flex-direction:column;background:#122316a3;backdrop-filter:blur(6px);text-align:center;padding:20px;z-index:3}
.sugar .veil h2{font-size:36px}
.sugar .minor{margin-top:18px;font-size:14px;text-decoration:underline;text-underline-offset:5px}
.sugar .veil button{min-height:36px}
@media(max-width:670px){
  .rsx .sugar .garden-mode{gap:12px;padding:5px 12px}
  .rsx .sugar .garden-mode button{font-size:14px;letter-spacing:0}
  .sugar .rail>a{font-size:13px;padding:10px}
  .sugar .intro{top:16%;left:0;width:100%;text-align:center}
  .sugar .intro h2{font-size:44px;margin:4px 0}
  .sugar .intro p{font-size:14px}
  .sugar .intro .primary{margin-top:14px;padding:11px 24px}
  .sugar .drive{width:clamp(49px,15vw,68px);height:clamp(49px,15vw,68px);font-size:15px}
  .sugar .tag{padding:8px 11px;font-size:13px;gap:6px}
  .sugar .controls>div{gap:8px}
}
@media(max-height:520px){
  .sugar .rail{top:7px}.sugar .intro{top:19%;left:5%;text-align:left;width:auto}
  .sugar .intro h2{font-size:34px;margin:0 0 4px}.sugar p{font-size:13px;line-height:1.6}
  .sugar .intro .primary,.sugar .veil .primary{margin-top:11px;padding:9px 20px}
  .sugar .mission,.sugar .stamp{top:54px}.sugar .tag{padding:7px 12px;font-size:13px}
  .sugar .notice:not(.arrival){top:28%}.sugar .arrival{bottom:9px}.sugar .guide{bottom:8px}
  .sugar .drive{width:53px;height:53px;font-size:14px}.sugar .controls{bottom:10px}
}
@media(max-width:355px){.rsx .sugar .garden-mode{gap:6px;padding-inline:8px}.sugar .rail>a{padding:8px}.sugar .arrival{gap:5px}.sugar .arrival .primary{padding:9px 12px;gap:5px;font-size:14px}}
`
function Icon({name}) {
  const paths={pause:'M8 5v14M16 5v14',right:'M9 5l7 7-7 7',left:'M15 5l-7 7 7 7',arrow:'M3 12h17m-6-6 6 6-6 6',candy:'M8 8 3 6l1 4-2 3 6 1m8-4 6 1-2 3 1 4-5-2M7 12a5 5 0 1 0 10 0 5 5 0 1 0-10 0M10 16l4-8'}
  return <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={name==='pause'?3:2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name]}/></svg>
}
const friends=['小兔','小狐','小熊']
export default function GardenCandy({modeSwitch,gameSwitch}){
  const canvas=useRef(null), game=useRef(null)
  const [hud,setHud]=useState({phase:'loading'})
  const [retry,setRetry]=useState(0)
  useEffect(()=>{
    let disposed=false
    setHud({phase:'loading'})
    import('./sugarForest').then(({startForest})=>{
      if(!disposed)game.current=startForest(canvas.current,setHud)
    }).catch(e=>{console.error(e);if(!disposed)setHud({phase:'error'})})
    return ()=>{disposed=true;game.current?.dispose();game.current=null}
  },[retry])
  const {phase,stage,meters,score,best,dirty}=hud
  function drive(key,label,icon){
    const release=e=>game.current?.press(key,false,e.pointerId)
    return <button type="button" aria-label={label} className={'drive '+key} onPointerDown={e=>{
      e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId)
      game.current?.press(key,true,e.pointerId)
    }} onPointerUp={release} onLostPointerCapture={release} onPointerCancel={release} onContextMenu={e=>e.preventDefault()}>{icon?<Icon name={key}/>:label}</button>
  }
  const guide='方向鍵或按住前進，左右轉向'
  const play=()=>game.current?.play()
  return <div className="sugar">
    <style>{CSS}</style>
    <canvas ref={canvas} aria-label="林間糖遞，使用方向鍵或畫面按鈕駕駛糖果車"/>
    <div className="rail"><Link href="/residency">← 駐地</Link>{modeSwitch}
      {phase==='run'&&<button className="circle" aria-label="暫停" onClick={()=>game.current?.pause()}><Icon name="pause"/></button>}
    </div>
    {phase==='intro'&&<>
      <div className="intro"><div className="eyebrow">CRADLE　/　趣界　01</div>
        <h2>林間糖遞</h2><p>三盒糖，送給林子裡的三位朋友。<br/>沿途撿到的糖，也一起送給牠們吧。</p>
        <button className="primary" onClick={play}>出發 <Icon name="arrow"/></button>
      </div>
      {gameSwitch}
    </>}
    {phase==='error'&&gameSwitch}
    {phase==='loading'&&<div className="notice" role="status">正在裝糖…</div>}
    {phase==='error'&&<div className="notice"><p>無法開啟 3D 畫面，請確認瀏覽器支援 WebGL 2。</p><button className="primary" onClick={()=>setRetry(n=>n+1)}>重新載入</button></div>}
    {(phase==='run'||phase==='stop')&&<>
      <div className="mission tag">{phase==='stop'? '送達 '+friends[stage]+'家':friends[stage]+'家'} <b>{meters} m</b></div>
      <div className="stamp tag"><Icon name="candy"/><b>{score} / 15</b>　{Math.min(stage+(phase==='stop'?1:0),3)} / 3 站</div>
      {phase==='run'&&<div className="controls"><div>{drive('left','左轉',true)}{drive('right','右轉',true)}</div>
        <div>{drive('brake','煞車')}{drive('go','前進')}</div></div>}
      {phase==='run'&&!dirty&&<div className="guide" style={{top:'32%',bottom:'auto',pointerEvents:'none'}}><span className="tag">{guide}</span></div>}
      {phase==='stop'&&<div className="notice arrival" role="status"><div className="tag">{friends[stage]}收到了糖果！</div><br/><button className="primary" onClick={play}>{stage===2?'查看旅程':'去'+friends[stage+1]+'家'} <Icon name="arrow"/></button></div>}
    </>}
    {(phase==='pause'||phase==='end')&&<div className="veil"><div className="eyebrow">林間糖遞　/　{phase==='end'?'三站送達':'途中小憩'}</div>
      <h2>{phase==='pause'?'歇一會兒':'糖都送到了'}</h2>
      <p>{phase==='pause'?guide:'沿途收集了 '+score+' 顆糖　·　最佳 '+best+' / 15'}<br/>{phase==='pause'?'方向鍵或 WASD 駕駛，空格鍵暫停':'小兔、小狐和小熊都收到了禮物。'}</p>
      <button className="primary" onClick={play}>{phase==='pause'?'繼續':'再跑一趟'} <Icon name="arrow"/></button>
      <button className="minor" onClick={()=>game.current?.reset()}>回到起點</button>
    </div>}
  </div>
}
