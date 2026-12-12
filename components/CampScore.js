'use client'
import CampPractice,{FontSize,ChordLine} from './CampPractice'
import {useState,useEffect,useRef} from 'react'
import {pitch,tuning,voicing} from './campKeys'

function fret(n){
  if(n==null)return null
  while(n<40)n+=12
  while(n>81)n-=12
  const s=tuning.findLastIndex(x=>x<=n)
  return {s,f:n-tuning[s]}
}

function Roll({slots,index,piano,go,choose}){
  const start=Math.max(0,index-4)
  const lines=piano?5:6
  return <svg viewBox="0 0 600 142" style={{width:'100%',maxHeight:'22dvh'}} aria-label={piano?'钢琴旋律谱':'吉他六线谱'}>
    <rect x={36+(index-start)*33} y="2" width="32" height="138" fill="#ed943c38" rx="7"/>
    {Array.from({length:lines},(_,i)=><g key={i}>
      <path d={'M32 '+(46+i*12)+'h564'} stroke="#ecd7b56b"/>
      {!piano&&<text x="14" y={50+i*12} fill="#ffcd90" fontSize="12">{5-i}</text>}
    </g>)}
    {piano&&<text x="0" y="91" fill="#ffcd90" fontSize="49">𝄞</text>}
    {slots.slice(start,start+17).map(({note,chord},j)=>{
      const i=start+j,prev=slots[i-1],tab=fret(note),active=i===index
      const changed=j===0||prev?.note!==note
      let n=note??60
      while(n<57)n+=12
      while(n>84)n-=12
      const step=(Math.floor(n/12)-5)*7+[0,0,1,1,2,3,3,4,4,5,5,6][n%12]
      const y=106-6*step
      return <g key={i} transform={'translate('+(52+33*j)+' 0)'} fill={active?'#ffbc67':'#fff1d7'} style={{cursor:'pointer'}} onClick={()=>{go(i/8);if(chord)choose(chord)}}>
        <rect x="-16" width="32" height="142" fill="transparent"/>
        {chord&&(j===0||chord!==prev?.chord)&&<text textAnchor="middle" y="17" fontSize="15" fill="#ffc584">{chord}</text>}
        {tab&&(piano?changed?<g>
          {[106,34,22].map(v=>(v===106?y>=v:y<=v)&&<path key={v} d={'M-10 '+v+'h20'} stroke="currentColor"/>)}
          {pitch(n).includes('#')&&<text x="-16" y={y+4}>♯</text>}
          <ellipse cy={y} rx="6" ry="4.7" transform={'rotate(-18 0 '+y+')'}/>
        </g>:<path stroke="currentColor" d={'M-16 '+y+'h32'}/>:<text x="0" y={110-tab.s*12} textAnchor="middle" fontSize="15" stroke="#191510" strokeWidth="3" paintOrder="stroke">{changed?tab.f:'·'}</text>)}
        {note!=null&&(changed||active)&&<text textAnchor="middle" y="135" fontSize="12">{pitch(note)}</text>}
      </g>
    })}
  </svg>
}
function ScoreText({value,choose,size}){
  return <pre style={{whiteSpace:'pre',font:size+'px/1.7 monospace'}}>{value.split(/(\b[A-G][#b]?(?:maj7|m7b5|m7|m|5|7|sus[24]|add9)?\b)/g).map((s,i)=>i%2&&(voicing(s)||['Cadd9','Dsus2','Dsus4','Asus2'].includes(s))?<button className="cf-token" key={i} onClick={()=>choose(s)}>{s}</button>:s)}</pre>
}

export default function CampScore({size,scale,controls,open,melody,group,api,listener}){
  const [sheet,setSheet]=useState(null),[src,setSrc]=useState('')
  const [slots,setSlots]=useState([]),[msg,status]=useState(''),[err,error]=useState('')
  const [piano,setPiano]=useState(false),[time,clock]=useState(0),[speed,rate]=useState(1)
  const [view,setView]=useState('sheet'),[zoom,resize]=useState(100),[follow,link]=useState(false)
  const [scroll,roll]=useState(0)
  const audio=useRef(null),job=useRef(0),worker=useRef(null),paper=useRef(null)
  const index=Math.min(slots.length-1,Math.floor(time*8)),current=slots[index],tab=fret(current?.note)
  const [assist,assistSet]=useState(false)
  useEffect(()=>{
    melody.current=assist&&open&&view==='music'&&tab?{s:tab.s,pitch:pitch(tuning[tab.s]+tab.f)}:null
    return ()=>{melody.current=null}
  },[assist,open,view,index,melody,slots])
  const choose=name=>controls.current?.(name)
  const go=t=>{if(audio.current){audio.current.currentTime=t;clock(t)}}
  useEffect(()=>()=>{job.current++;worker.current?.terminate()},[])
  useEffect(()=>()=>{if(src)URL.revokeObjectURL(src)},[src])
  useEffect(()=>()=>{if(sheet?.url)URL.revokeObjectURL(sheet.url)},[sheet])
  useEffect(()=>{if(!open)audio.current?.pause()},[open])
  useEffect(()=>{
    if(open&&view!=='course'&&follow&&current?.chord)controls.current?.(current.chord)
  },[open,view,follow,current?.chord,controls])
  useEffect(()=>{
    if(!open||!scroll||view!=='sheet')return
    const id=setInterval(()=>{if(paper.current)paper.current.scrollTop+=scroll},80)
    return ()=>clearInterval(id)
  },[open,scroll,view])
  async function upload(file){
    if(!file)return
    error('')
    try{
      if(file.size>20*1024*1024)throw Error()
      const kind=/\.pdf$/i.test(file.name)?'pdf':/\.(png|jpe?g|webp)$/i.test(file.name)?'img':'text'
      if(kind==='text'&&(!/\.(txt|tab|cho|chordpro|pro)$/i.test(file.name)||file.size>150000))throw Error()
      setSheet({name:file.name,kind,...(kind==='text'?{value:await file.text()}:{url:URL.createObjectURL(file)})})
      resize(100);roll(0);setView('sheet')
    }catch{error('请选 PDF、JPG、PNG、WebP（限 20 MB）或 TXT、TAB、ChordPro（限 150 KB）')}
  }
  async function analyze(file){
    if(!file)return
    if(file.size>60*1024*1024){error('请选择 60 MB 以内的音频');return}
    const ticket=++job.current
    worker.current?.terminate()
    audio.current?.pause()
    setSrc(URL.createObjectURL(file));clock(0);rate(1);setSlots([]);setView('music');link(false);assistSet(false);error('')
    status('正在读取音乐…')
    try{
      const decode=new OfflineAudioContext(1,1,11025)
      const buf=await decode.decodeAudioData(await file.arrayBuffer())
      if(ticket!==job.current)return
      if(buf.duration>600){status('可跟听。自动扒谱请选 10 分钟以内的片段。');return}
      const pcm=new Float32Array(buf.length)
      for(let c=0;c<buf.numberOfChannels;c++){
        const channel=buf.getChannelData(c)
        for(let i=0;i<pcm.length;i++)pcm[i]+=channel[i]/buf.numberOfChannels
      }
      const w=new Worker('/camp-transcribe.js')
      worker.current=w
      w.onerror=()=>{if(ticket===job.current)status('分析失败，请重新选择音频');w.terminate()}
      w.onmessage=({data})=>{
        if(ticket!==job.current)return
        if(data.slots){
          setSlots(data.slots)
          status(data.slots.some(x=>x.note!=null)?'':'未识别到清晰的音高，请尝试独奏录音')
          w.terminate()
        }else status('分析音高与和弦 '+data.progress+'%')
      }
      w.postMessage(pcm,[pcm.buffer])
    }catch{if(ticket===job.current)status('无法解析音频，请尝试 MP3 或 WAV')}
  }
  const raf=useRef(0)
  useEffect(()=>()=>cancelAnimationFrame(raf.current),[])
  function tick(){
    cancelAnimationFrame(raf.current)
    const a=audio.current
    if(!a)return
    clock(a.currentTime)
    if(!a.paused)raf.current=requestAnimationFrame(tick)
  }
  function download(){
    const rows=[]
    for(let i=0;i<slots.length;i+=16){
      const chunk=slots.slice(i,i+16)
      const row=fn=>chunk.map((x,j)=>String(fn(x,j)??'').padEnd(5)).join('')
      rows.push((i/8)+' s   '+row(x=>x.chord))
      if(!piano)for(let s=5;s>=0;s--)rows.push(pitch(tuning[s])+' |  '+row(x=>{const t=fret(x.note);return t?.s===s?t.f:'-'}).replaceAll(' ','-'))
      rows.push('音名  '+row(x=>x.note==null?'':pitch(x.note))+'\n')
    }
    const a=document.createElement('a')
    a.href=URL.createObjectURL(new Blob(['篝火 · 每格 0.125 秒，连续相同音为延音参考\n'+rows.join('\n')],{type:'text/plain;charset=utf-8'}))
    a.download=piano?'钢琴旋律.txt':'吉他六线谱.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
  }
  return <aside className="cf-score" hidden={!open} aria-label="篝火谱架">
    <div className="cf-line">
      <label>＋ 吉他谱<input type="file" aria-label="上传吉他谱" accept=".pdf,.jpg,.jpeg,.png,.webp,.txt,.tab,.cho,.pro,.chordpro" onChange={e=>{upload(e.target.files[0]);e.target.value=''}}/></label>
      <label>♫ 音乐扒谱<input type="file" aria-label="上传音乐" accept="audio/*" onChange={e=>{analyze(e.target.files[0]);e.target.value=''}}/></label>
      <button aria-pressed={view==='course'} onClick={()=>{audio.current?.pause();setView(view==='course'?'sheet':'course')}}>{view==='course'?'返回谱面':'和弦练习'}</button>
      {src&&<button onClick={()=>setView(view==='music'?'sheet':'music')}>{view==='music'?'看原谱':'看扒谱'}</button>}
      {(view!=='sheet'||!sheet||sheet.kind==='text')&&<FontSize size={size} scale={scale}/>}
    </div>
    {err&&<p role="alert">{err}</p>}
    {open&&view==='course'&&group&&<CampPractice size={size} scale={scale} group={group} api={api} listener={listener}/>}
    {src&&<div className="cf-line" style={{display:view==='course'?'none':'flex'}}>
      <audio key={src} controls ref={audio} src={src} onPlay={tick} onSeeked={tick} onPause={tick} onLoadedMetadata={()=>{audio.current.volume=.55}}/>
      <button onClick={()=>{const v=speed===1 ? .75 : speed===.75 ? .5 : 1;rate(v);audio.current.playbackRate=v}}>{speed}×</button>
    </div>}
    {msg&&<p role="status">{msg}</p>}
    <div hidden={view!=='sheet'}>
      {sheet?<div className="cf-line"><span>{sheet.name}</span>{sheet.kind!=='pdf'&&<button onClick={()=>roll((scroll+1)%4)}>{scroll?'滚谱 '+scroll:'自动滚谱'}</button>}
      {sheet.kind==='img'&&<button onClick={()=>resize(zoom===200?100:zoom+50)}>{zoom}%</button>}</div>:null}
      <div className="cf-paper" key={sheet?.name} ref={paper}>
        {sheet?.kind==='pdf'?<iframe title="吉他谱" src={sheet.url+'#toolbar=1&view=FitH'} style={{width:'100%',height:'32dvh'}}/>:sheet?.kind==='img'?<img alt="吉他谱" src={sheet.url} style={{width:zoom+'%',maxWidth:'none'}}/> :sheet?<ScoreText size={size} choose={choose} value={sheet.value}/>:<ChordLine size={size} choose={choose} chords={['C','G','Am','Em','F','C','Dm','G']}/>} 
      </div>
    </div>
    {view==='music'&&current&&<>
      <div className="cf-line">
        <button aria-pressed={!piano} onClick={()=>setPiano(false)}>六线谱</button>
        <button aria-pressed={piano} onClick={()=>setPiano(true)}>钢琴</button>
        <button aria-pressed={follow} onClick={()=>{link(!follow);assistSet(false)}}>自动换和弦 {follow?'开':'关'}</button>
        <button aria-pressed={assist} onClick={()=>{assistSet(!assist);link(false)}}>辅助按品 {assist?'开':'关'}</button>
        <button onClick={download}>导出 TXT</button>
      </div>
      {current.chord&&<button className="cf-token" style={{fontSize:size}} onClick={()=>choose(current.chord)}>{current.chord}</button>}
      <Roll {...{slots,index,piano,go,choose}}/>
      <p>{current.chord||'和弦待定'}　{tab?(piano&&!assist?pitch(current.note):'小键盘 '+tab.s+' · '+tab.f+' 品'):'休止'}　·　每格 ⅛ 秒，点击定位</p>
      <small>旋律参考谱，超出音域移八度。辅助按品时按所示数字拨旋律，混音请听辨校正。</small>
    </>}
  </aside>
}
