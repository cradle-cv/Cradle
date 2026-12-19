'use client'
import GardenYuzhang from './GardenYuzhang'
import { useEffect, useRef, useState } from 'react'

// View: caption, English, plate, top/bottom pixels, focal point, zoom range, water bounds.
// City labels use historical names. Old city=hangzhou links still select Lin’an.
const linan = {
 name:'臨安',plates:['a','b','c','d','e'].map(k=>'/garden/west-lake-'+k+'.webp'),
 shots:[
 ['臨安','West Lake · Lin’an',2,0,462,.5,.5,1,1.075, .58,.74,.26,.47],
 ['苏堤春晓','Spring Dawn on Su Causeway',2,463,1029,.5,.45,1,1.21,.78,.99,.45,.59],
 ['曲院风荷','Lotus in the Breeze',2,1030,1536,.57,.56,1.17,1.01,.59,.94,0,.43],
 ['平湖秋月','Autumn Moon on the Lake',3,0,511,.82,.33,1.01,1.12,.72,1,.44,1],
 ['断桥残雪','Lingering Snow on Broken Bridge',0,1024,1536,.42,.6,1.02,1.18,.68,1,0,1],
 ['柳浪闻莺','Orioles in the Willows',3,512,1023,.21,.24,1.18,1.01,.67,1,.78,1],
 ['花港观鱼','Fish at Flower Harbor',3,1024,1536,.52,.55,1.04,1.16,.22,1,.32,1],
 ['双峰插云','Twin Peaks Piercing the Clouds',4,0,511,.5,.35,1.13,1,.93,1,0,1],
 ['雷峰夕照','Sunset over Leifeng Pagoda',1,1024,1536,.72,.12,1.01,1.1,.72,1,0,1],
 ['南屏晚钟','Evening Bell on Nanping Hill',4,512,1023,.29,.49,1.16,1,.52,.61,.81,1],
 ['三潭印月','Three Pools Mirroring the Moon',4,1024,1536,.62,.21,1.1,1,.59,1,.28,1]
 ]
}
const seconds=72/11
function renderView(g,plate,i,shot,u,t,alpha){
 const {width:w,height:h}=g.canvas
 const [,,,top,bottom,anchor,vertical,from,to,line,end,left,right]=shot
 const W=plate.naturalWidth-10,H=bottom-top-12
 const overview=!i
 const aspect=W/H
 const wideView=overview||i===7||i===10
 const fit=wideView&&(w/h<aspect*.84||w/h>aspect*1.3)
 const z=(fit?Math.min(w/W,h/H):Math.max(w/W,h/H))*(from+(to-from)*u)
 const sw=Math.min(W,w/z),sh=Math.min(H,h/z)
 const axis=Math.max(0,Math.min(1,anchor+(i%2?1:-1)*(u-.5)*.2))
 const sx=5+(W-sw)*axis,sy=top+6+(H-sh)*(vertical+.14*(.5-u))
 const px=(w-sw*z)/2,py=(h-sh*z)/2
 g.globalAlpha=alpha
 if(fit){g.fillStyle='#111b23';g.fillRect(0,0,w,h)}
 g.drawImage(plate,sx,sy,sw,sh,px,py,sw*z,sh*z)
 const start=Math.max(0,(top+(bottom-top)*line-sy)*z)
 const stop=Math.min(sh*z,(top+(bottom-top)*end-sy)*z)
 const x1=Math.max(sx,left*plate.naturalWidth),x2=Math.min(sx+sw,right*plate.naturalWidth)
 const step=Math.max(2,Math.ceil(h/420))
 if(x2>x1)for(let y=Math.ceil(start);y<stop;y+=step){
   const depth=Math.min(1,(y-start)/(.09*h),(stop-y)/(.035*h))
   const row=sy+y/z
   const dx=depth*(Math.sin(row*1.4+t*1.5)+.65*Math.sin(row*.41-t*1.9))
   g.drawImage(plate,x1+dx,row,x2-x1,step/z,px+(x1-sx)*z,py+y,(x2-x1)*z,step)
 }
 g.globalAlpha=1
}
export default function GardenCity({initialCity, musicOn, toggleMusic, modeSwitch}) {
 const [city,setCity]=useState(initialCity)
 useEffect(()=>{
   setCity(new URL(window.location.href).searchParams.get('city')==='yuzhang'?'yuzhang':'linan')
 },[])
 function choose(next){
   if(next===city)return
   if(musicOn)toggleMusic()
   const url=new URL(window.location.href)
   url.searchParams.set('mode','city')
   url.searchParams.set('city',next)
   window.history.replaceState(null,'',url.pathname+url.search+url.hash)
   setCity(next)
 }
 const cities=<strong>
   <span className="garden-mode" role="group" aria-label="选择城市" style={{justifyContent:'center'}}>
     <button type="button" aria-pressed={city==='linan'} onClick={()=>choose('linan')}>臨安</button>
     <button type="button" aria-pressed={city==='yuzhang'} onClick={()=>choose('yuzhang')}>豫章</button>
   </span>
 </strong>
 return city==='yuzhang'
   ? <GardenYuzhang cities={cities} modeSwitch={modeSwitch} />
   : <WestLake cities={cities} modeSwitch={modeSwitch} musicOn={musicOn} toggleMusic={toggleMusic}/>
}

function WestLake({film=linan,musicOn,toggleMusic,modeSwitch,cities}){
 const canvas=useRef(null),clock=useRef(0),playing=useRef(false),progress=useRef(null),caption=useRef(null)
 const [index,setIndex]=useState(0),[paused,setPaused]=useState(true),[status,setStatus]=useState('正在入画…'),[attempt,retry]=useState(0)
 const [wide,setWide]=useState(false)
 const count=film.shots.length
 function jump(i){clock.current=i*seconds+.0001;setIndex(i)}
 function toggle(){playing.current=!playing.current;setPaused(!playing.current)}
 useEffect(()=>{
   const el=canvas.current,g=el.getContext('2d')
   const layer=document.createElement('canvas'),ctx=layer.getContext('2d')
   let live=true,id,last=0,dirty=true,shown=-1,current=-1
   const plates=film.plates.map(src=>{const img=new Image();img.src=src;return img})
   const observer=new ResizeObserver(()=>{
     const ratio=Math.min(window.devicePixelRatio||1,1.5,1800/Math.max(1,el.clientWidth))
     el.width=Math.max(1,Math.round(el.clientWidth*ratio));el.height=Math.max(1,Math.round(el.clientHeight*ratio));dirty=true
   })
   observer.observe(el)
   function draw(ms){
     id=requestAnimationFrame(draw)
     if(ms-last<39&&!dirty)return
     const dt=last&&ms-last<500?(ms-last)/1000:0;last=ms
     if(playing.current){clock.current+=dt;if(clock.current>=count*seconds)clock.current-=(count-1)*seconds}
     else if(!dirty&&shown===clock.current)return
     dirty=false;shown=clock.current
     const i=Math.min(count-1,Math.floor(shown/seconds)),local=shown%seconds,next=i===count-1?1:i+1
     const blend=Math.max(0,(local-seconds+1.1)/1.1)
     const paint=(target,k,u)=>renderView(target,plates[film.shots[k][2]],k,film.shots[k],u,shown,1)
     paint(g,i,i===0?local/seconds:(local+1.1)/(seconds+1.1))
     if(blend){
       paint(ctx,next,blend*1.1/(seconds+1.1))
       g.globalAlpha=blend*blend*(3-2*blend);g.drawImage(layer,0,0);g.globalAlpha=1
     }
     const {width:w,height:h}=el
     g.fillStyle='#fff'
     if(i===4)for(let j=1;j<=90;j++){
       const x=((j*.61803+shown*.006+.012*Math.sin(shown*.6+j))%1)*w
       const y=((j*.38294+shown*(.019+.005*(j%7)))%1)*h
       g.globalAlpha= (.12+.09*(j%5))*(1-blend);g.beginPath();g.arc(x,y,.45+(j%4)*.36,0,Math.PI*2);g.fill()
     }
     g.globalAlpha=1
     if(i!==current){setIndex(i);current=i}
     progress.current.style.transform='scaleX('+(shown/(count*seconds))+')'
     caption.current.style.opacity=String(Math.min(1,local+.6,1-blend))
   }
   setStatus('正在入画…')
   Promise.all(plates.map(p=>p.decode())).then(()=>{
     if(!live)return
     playing.current=!window.matchMedia('(prefers-reduced-motion: reduce)').matches
     setPaused(!playing.current);setStatus('');id=requestAnimationFrame(draw)
   }).catch(()=>{if(live)setStatus('画面加载失败')})
   return ()=>{live=false;cancelAnimationFrame(id);observer.disconnect()}
 },[film,count,attempt])
 const room=useRef(null)
 useEffect(()=>{
   const escape=e=>{if(e.key==='Escape')setWide(false)}
   const change=()=>setWide(document.fullscreenElement===room.current)
   document.addEventListener('keydown',escape);document.addEventListener('fullscreenchange',change)
   return ()=>{document.removeEventListener('keydown',escape);document.removeEventListener('fullscreenchange',change)}
 },[])
 async function expand(){
   if(wide){setWide(false);if(document.fullscreenElement===room.current)await document.exitFullscreen();return}
   setWide(true)
   try{await room.current.requestFullscreen?.()}catch{/* Use the in-page cinema view. */}
 }
 return <div className={'lake'+(wide?' cinema':'')} ref={room}>
   <canvas ref={canvas} aria-label="臨安西湖全景与西湖十景"/>
   <div className="lake-shade"/>
   <div className={'lake-caption'+(index===0?' opening':'')} ref={caption}>
     {!status&&<><div>{film.shots[index][0]}</div><small>{film.shots[index][1]}</small></>}
   </div>
   {status&&<div className="lake-loading" role="status">{status} {status==='画面加载失败'&&<button type="button" onClick={()=>retry(n=>n+1)}>重试</button>}</div>}
   <button type="button" className="lake-expand" onClick={expand}>{wide?'退出全屏':'全屏'}</button>
   <div className="rsx-dock lake-dock">
     <div className="lake-head">{modeSwitch}{cities}
       <div className="tools">
         <button type="button" className="rsx-tool" onClick={toggle} disabled={!!status}>{paused?'播放':'暂停'}</button>
         <button type="button" className="rsx-tool" onClick={toggleMusic}>{musicOn?'止乐':'奏乐'}</button>
       </div>
     </div>
     <div className="lake-track"><i ref={progress}/></div>
     <div className="lake-shots" aria-label="西湖取景">
       {film.shots.map(([name],i)=><button key={name} type="button" aria-pressed={i===index} onClick={()=>jump(i)}>{i?name:'全景'}</button>)}
     </div>
   </div>
 </div>
}
