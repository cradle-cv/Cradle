'use client'
import { useEffect, useRef, useState } from 'react'

const chapters = ['片头', ...["章江晓渡","西山远翠","洪崖丹井","苏圃春蔬","徐亭烟柳","铁柱仙踪","南浦飞云","滕阁秋风","龙沙夕照","东湖夜月"]]
// Hu Yan, Yian Wenxuan, juan 2, folios 17a to 18b. Order follows the light in the film.
const lines = ['', '沙上人初集　渡头天已明', '染空寒欲滴　映日暖还飘', '碧藓春阴合　寒泉夜月孤', '湖上苏公圃　青青春雨余', '惟留数株柳　长伴翠烟间', '非铁亦非石　屹然方沼中', '不学化苍狗　长留伴白鸥', '秋风起南浦　夕照在西山', '津晚人争渡　林寒鸟独还', '人家灯火静　渔艇钓丝收']
const start = i => i ? 4 + 6*(i-1) : 0

export default function GardenYuzhang({ cities, modeSwitch }) {
  const video=useRef(null), room=useRef(null), progress=useRef(null)
  const [index,setIndex]=useState(0)
  const [paused,setPaused]=useState(true)
  const [silent,setSilent]=useState(true)
  const [wide,setWide]=useState(false)
  const [error,setError]=useState(false)
  const [loading,setLoading]=useState(true)
  const [titles,setTitles]=useState(false)
  const pending=useRef(null)

  function sync(){
    const t=video.current.currentTime
    setIndex(t<4?0:Math.min(10,1+Math.floor((t-4)/6)))
    if(progress.current)progress.current.style.transform='scaleX('+Math.min(1,t/64)+')'
  }
  function play(){
    const v=video.current
    v.play().catch(()=>{if(v.paused)setPaused(true)})
  }
  useEffect(()=>{
    const v=video.current
    if(!window.matchMedia('(prefers-reduced-motion: reduce)').matches)play()
    function changed(){setWide(document.fullscreenElement===room.current)}
    function escape(e){if(e.key==='Escape')setWide(false)}
    document.addEventListener('fullscreenchange',changed)
    document.addEventListener('keydown',escape)
    return ()=>{
      v.pause()
      document.removeEventListener('fullscreenchange',changed)
      document.removeEventListener('keydown',escape)
    }
  },[])
  function jump(i){
    const v=video.current
    const pos=start(i)+(i ? 0.74 : 0)
    if(v.readyState<1)pending.current=pos
    else v.currentTime=pos
    setIndex(i)
    if(!paused)play()
  }
  function toggle(){
    if(video.current.paused)play()
    else video.current.pause()
  }
  function toggleSound(){
    const v=video.current
    v.muted=!v.muted
    setSilent(v.muted)
    if(!v.muted&&v.paused)play()
  }
  async function expand(){
    if(wide){
      setWide(false)
      if(document.fullscreenElement===room.current)await document.exitFullscreen()
      return
    }
    setWide(true)
    try{ await room.current.requestFullscreen?.() }catch{/* In-page cinema on mobile. */}
  }
  return <div ref={room} className={'lake yuzhang'+(wide?' cinema':'')}>
    <style>{`
      .rsx .yuzhang{background:#0d1a21;isolation:isolate}
      .rsx .yuzhang:before{content:'';position:absolute;inset:0;background:center/cover url('/garden/yuzhang/dawn.webp');opacity:.29;filter:blur(20px);z-index:-1}
      .rsx .yuzhang video{display:block;position:absolute;inset:0;width:100%;height:100%;object-fit:contain}
      .rsx .yuzhang .lake-dock{width:min(900px,calc(100% - 24px))}
      .rsx .yuzhang .lake-expand{display:flex;align-items:center;gap:12px;padding:6px 14px}
      .rsx .yuzhang .lake-expand button{color:inherit;font:inherit;cursor:pointer;border:none;padding:1px 2px;background:none}
      .rsx .yuzhang .lake-expand button[aria-pressed=true]{color:#f4d394}
      .rsx .yuzhang .lake-caption{font-size:clamp(19px,2vw,32px);text-shadow:0 1px 6px #11202a}
      .rsx .yuzhang .lake-caption small{font:15px/2.1 "Songti SC","SimSun",serif;letter-spacing:.1em;text-transform:none}
      .rsx .yuzhang .lake-caption small:before{display:none}
      .rsx .yuzhang .lake-caption span{display:block;font:12px/1.5 serif;letter-spacing:.1em}
      .rsx .yuzhang .lake-caption{color:#fffdf4;filter:drop-shadow(0 1px 3px #0a1721)}
      @media(max-height:550px){.rsx .yuzhang .lake-caption span{display:none}}
      .rsx .yuzhang .lake-loading{color:white;background:#10232bac;padding:.7em 1.1em;border-radius:4px}
      .rsx .yuzhang .lake-loading button{cursor:pointer;color:white;text-decoration:underline}
      @media(max-aspect-ratio:1/1){.rsx .yuzhang:not(.cinema) video{height:calc(100% - 100px);top:0}}
      @media(max-width:480px){.rsx .yuzhang .lake-head{column-gap:5px}.rsx .yuzhang .lake-expand{right:10px;gap:8px}}
      @media(max-height:550px){.rsx.city .yuzhang .lake-shots{display:flex;overflow-x:auto}.rsx .yuzhang .lake-shots button{flex:none;padding-inline:9px}}
    `}</style>
    <video ref={video} src="/garden/yuzhang/river.mp4?v=e15f9593" poster="/garden/yuzhang/dawn.webp"
      aria-label="南昌 · 豫章十景" playsInline loop preload="auto" muted={silent}
      onLoadedMetadata={()=>{if(pending.current!==null){video.current.currentTime=pending.current;pending.current=null}}}
      onTimeUpdate={sync} onSeeked={sync} onWaiting={()=>setLoading(true)}
      onCanPlay={()=>setLoading(false)} onPlaying={()=>{setLoading(false);setPaused(false)}}
      onPause={()=>setPaused(true)} onError={()=>{setError(true);setLoading(false)}} />
    <div className="lake-shade"/>
    {titles&&index>0&&<div className="lake-caption">{chapters[index]}<small>{lines[index]}</small><span>明 · 胡俨《豫章十咏》</span></div>}
    {(loading||error)&&<div className="lake-loading" role="status">{error?
      <>画面加载失败　<button type="button" onClick={()=>{setError(false);setLoading(true);video.current.load();play()}}>重试</button></>:'正在入画…'}</div>}
    <div className="lake-expand">
      {wide&&<><button type="button" onClick={toggle}>{paused?'播放':'暂停'}</button>
        <button type="button" onClick={toggleSound}>{silent?'奏乐':'止乐'}</button></>}
      <button type="button" aria-pressed={titles} onClick={()=>setTitles(!titles)}>景名</button>
      <button type="button" onClick={expand}>{wide?'退出全屏':'全屏'}</button>
    </div>
    <div className="rsx-dock lake-dock">
      <div className="lake-head">{modeSwitch}{cities}
        <div className="tools">
          <button type="button" className="rsx-tool" onClick={toggle}>{paused?'播放':'暂停'}</button>
          <button type="button" className="rsx-tool" aria-pressed={!silent} onClick={toggleSound}>{silent?'奏乐':'止乐'}</button>
        </div>
      </div>
      <div className="lake-track"><i ref={progress}/></div>
      <div className="lake-shots" role="group" aria-label="南昌豫章十景">
        {chapters.map((name,i)=><button type="button" key={name} aria-pressed={index===i} onClick={()=>jump(i)}>{name}</button>)}
      </div>
    </div>
  </div>
}
