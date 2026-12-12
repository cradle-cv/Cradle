'use client'
import {useEffect,useRef,useState} from 'react'

function clock(seconds){
  return String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0')
}
export default function CampRecorder({api}){
  const [phase,set]=useState('idle'),[sec,tick]=useState(0)
  const [takes,list]=useState([]),[opened,open]=useState(false),[error,warn]=useState('')
  const active=useRef(null),urls=useRef(new Set())
  useEffect(()=>{
    const guard=e=>{if(active.current){e.preventDefault();e.returnValue=''}}
    window.addEventListener('beforeunload',guard)
    return ()=>{
      window.removeEventListener('beforeunload',guard)
      const take=active.current
      active.current=null
      if(take?.rec?.state==='recording')take.rec.stop()
      take?.release?.()
      urls.current.forEach(url=>URL.revokeObjectURL(url))
    }
  },[])
  async function record(){
    if(active.current)return
    const take={}
    active.current=take
    open(false);warn('');set('wait');tick(0)
    try{
      if(typeof MediaRecorder==='undefined')throw Error()
      const voice=await api.current.audio()
      if(active.current!==take)return
      const dest=voice.gate.context.rawContext.createMediaStreamDestination()
      take.release=()=>{
        clearInterval(take.timer)
        try{voice.gate.disconnect(dest)}catch{}
        dest.stream.getTracks().forEach(t=>t.stop())
      }
      voice.gate.connect(dest)
      const mimeType=['audio/webm;codecs=opus','audio/mp4','audio/ogg;codecs=opus'].find(type=>MediaRecorder.isTypeSupported(type))
      const rec=new MediaRecorder(dest.stream,mimeType?{mimeType}:undefined)
      take.rec=rec
      const chunks=[]
      rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)}
      rec.onerror=()=>{warn('录音中断，请检查片段。');open(true)}
      rec.onstop=()=>{
        if(active.current!==take)return
        take.release();active.current=null;set('idle');open(true)
        if(!chunks.length){warn('未录到音频，请稍后重试');return}
        const type=chunks[0].type||rec.mimeType
        const url=URL.createObjectURL(new Blob(chunks,{type}))
        urls.current.add(url)
        const ext=type.includes('mp4')?'m4a':type.includes('ogg')?'ogg':'webm'
        list(old=>[{url,file:'篝火即兴_'+Date.now()+'.'+ext,duration:clock(Math.round((performance.now()-take.at)/1000))},...old])
      }
      rec.start(1000)
      set('live')
      take.at=performance.now()
      take.timer=setInterval(()=>tick(Math.floor((performance.now()-take.at)/1000)),500)
    }catch{
      take.release?.();active.current=null;set('idle');open(true)
      warn('无法开启内录，请使用新版 Chrome 或 Edge 重试。')
    }
  }
  function stop(){
    const r=active.current?.rec
    if(r?.state==='recording'){set('wait');r.stop()}
  }
  return <>
    <button className="cf-rec" data-phase={phase} title="只录制吉他声" disabled={phase==='wait'} onClick={phase==='live'?stop:record} >{phase==='live'?'■ '+clock(sec):phase==='wait'?'处理中':'内录'}</button>
    {(takes.length>0||error)&&phase==='idle'&&<button onClick={()=>open(!opened)} aria-expanded={opened}>录音</button>}
    {opened&&<aside className="cf-takes" aria-label="本次录音">
      <div>吉他内录　<button onClick={()=>open(false)}>收起 ×</button></div>
      {error&&<p role="alert">{error}</p>}
      {takes.length>0&&<small>仅本次页面保留，请在离开前下载。</small>}
      {takes.map((t,i)=><section key={t.url}>
        <span>即兴 {takes.length-i} · {t.duration}</span>
        <a href={t.url} download={t.file}>下载</a>
        <audio controls src={t.url} aria-label={'回听即兴 '+(takes.length-i)}/>
      </section>)}
    </aside>}
    <style>{`
    .cf-room .cf-tools button.cf-rec{border-radius:24px;background:#622a21cf;color:#ffe8d0;border:1px solid #ff956970;min-height:30px;padding:3px 10px;font-weight:600;white-space:nowrap}
    .cf-rec[data-phase=idle]::before{content:'';display:inline-block;width:9px;height:9px;margin-right:6px;border-radius:50%;background:#ff684e;box-shadow:0 0 8px #ff563b}
    .cf-room .cf-tools button.cf-rec[data-phase=live]{background:#bd382d;color:white;border-color:#ffac8e;box-shadow:0 0 14px #eb4c3644}
    .cf-takes{position:fixed;right:2vw;top:65px;background:#0b1519f7;padding:14px;border:1px solid #ffdca53d;border-radius:14px;width:min(335px,95vw);max-height:52dvh;overflow:auto}
    .cf-takes section{margin-top:12px}.cf-takes a{float:right;color:#ffc181}.cf-takes audio{margin-top:5px;width:100%;height:34px}
    .cf-takes small{color:#e1cdb0}
    @media(max-width:540px){.cf-room .cf-tools{max-width:calc(100vw - 88px);flex-wrap:wrap;justify-content:flex-end}}
    `}</style>
  </>
}
