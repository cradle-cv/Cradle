'use client'
import {useEffect,useRef,useState} from 'react'
import {authFetch} from '@/lib/authFetch'
import {supabase} from '@/lib/supabase'
import {fly} from './atticEngine'
import ResidencyExitButton from './ResidencyExitButton'
import './attic-orbit.css'

const terrain=['海岛','云海','冰原','熔岩','砂岩']
const initial={id:'home',name:'我的星球',story:'',terrain:0,hue:202,seed:427,rings:true,moons:1,shared:false}
const wild=['青梧','落日港','薄冰','余烬','鲸背','暮砂','雾川','紫罗兰','弦月','灯塔','弥生','远潮'].map((name,i)=>({
 id:'wild'+i,name,hue:[175,28,214,9,192,37,112,262,185,331,48,217][i],seed:1027+i*73,terrain:[0,1,2,3,1,4,0,1,2,3,4,0][i],moons:i%4,rings:i%3===1,
 story:['潮水退去，露出一条穿过群岛的路。','每到黄昏，两道光环便投下长长的影子。','冰层下有一片不见天日的海。','山脊到了夜里才亮起来。','沿着云带向北，风暴已经持续了七百年。','石头记得风曾经吹过的方向。','树冠相接，像一座漂浮的城。','这里一年只有一个漫长的春天。','一座无声的冰川正缓缓移向赤道。','黑色平原上，细小的火山此起彼伏。','在这颗星球上，沙丘会唱歌。','从最远的海岸，仍能看见阁楼。'][i]}))
export default function AtticOrbit(){
 const canvas=useRef(),state=useRef(),sound=useRef(),generation=useRef(0)
 const [mine,setMine]=useState(initial),[neighbors,setNeighbors]=useState([]),[draft,D]=useState(null),[selected,S]=useState(''),[panel,P]=useState(false),[access,A]=useState(0),[msg,M]=useState(''),[busy,B]=useState(false),[music,U]=useState(false)
 const [motion,setMotion]=useState(null)
 useEffect(()=>{
  const query=matchMedia('(prefers-reduced-motion: reduce)')
  let saved
  try{saved=localStorage.getItem('attic-light-motion')}catch{}
  setMotion(saved===null||saved===undefined?!query.matches:saved==='on')
 },[])
 function toggleMotion(){
  const next=!motion
  setMotion(next)
  try{localStorage.setItem('attic-light-motion',next?'on':'off')}catch{}
 }
 const list=[draft||mine,...wild,...neighbors],index=list.findIndex(p=>p.id===selected),planet=list[index]
 state.current={list,selected,editing:!!draft,motion}
 useEffect(()=>fly(canvas.current,state,id=>{S(id);P(false);M('')}),[])
 useEffect(()=>{
  let user
  const {data:{subscription}}=supabase.auth.onAuthStateChange((event,session)=>{
   const id=session?.user.id||null
   if(user===id)return
   user=id;const n=++generation.current
   setMine(initial);setNeighbors([]);D(null);A(id?0:401);B(false);M('');S('')
   if(!id)return
   setTimeout(async()=>{try{
    const r=await authFetch('/api/attic-worlds'),d=await r.json()
    if(n!==generation.current)return
    A(r.status);if(!r.ok){M(d.error);return}
    if(d.mine)setMine({...d.mine,id:'home',saved:true})
    setNeighbors(d.neighbors)
   }catch{if(n===generation.current){A(503);M('星图读取失败，请刷新页面。')}}},0)
  })
  return ()=>{generation.current++;subscription.unsubscribe()}
 },[])
 async function save(){
  if(busy||access!==200)return
  const n=generation.current;B(true)
  try{const r=await authFetch('/api/attic-worlds',{method:'POST',body:draft}),d=await r.json()
   if(n!==generation.current)return
   if(!r.ok)throw Error(d.error)
   setMine({...d,id:'home',saved:true});D(null);M(d.shared?'已保存，驻地邻居可见':'已保存，仅自己可见')
  }catch(e){if(n===generation.current)M(e.message||'未保存，请重试')}finally{if(n===generation.current)B(false)}
 }
 function travel(id){S(id);P(false);M('')}
 const update=patch=>D(old=>({...old,...patch}))
 return <main className="ao">
 <canvas ref={canvas} aria-label="三维星图，拖动旋转、滚轮或双指缩放，点选星球飞近"/>
 <ResidencyExitButton theme="dark"/>
 <div className="ao-top"><button disabled={motion===null} onClick={toggleMotion}>{motion===false?'▷ 开启动效':'Ⅱ 暂停动效'}</button><button onClick={async()=>{if(music)sound.current.pause();else try{sound.current.volume=.32;await sound.current.play()}catch{M('音乐暂时不可用');return}U(!music)}}>{music?'关闭音乐':'♫ 音乐'}</button><a href="/residency/attic/lanterns">旧天灯</a></div>
 <audio ref={sound} src="/audio/attic.mp3" loop preload="none"/>
 {!draft&&<><header>
 {planet&&<><h1>{planet.name}</h1>{planet.author&&<small>{planet.author}</small>}</>}
 {planet?.story&&<p>{planet.story}</p>}{msg&&<p role="status">{msg}</p>}</header>
 <footer aria-label="星球导航">{planet&&<div><button onClick={()=>travel(list[(index+list.length-1)%list.length].id)} aria-label="上一颗" title="上一颗">‹</button><button onClick={()=>travel('')}>星河</button><button onClick={()=>travel(list[(index+1)%list.length].id)} aria-label="下一颗" title="下一颗">›</button></div>}
 <div><button onClick={()=>P(!panel)}>星图</button><button onClick={()=>travel('home')} title="我的星球">回家</button><button className="warm" onClick={()=>{travel('home');D({...mine})}} title="设计我的星球">造星</button></div></footer></>}
 {panel&&!draft&&<aside><button className="close" aria-label="关闭目录" onClick={()=>P(false)}>×</button><h2>驻地邻居 · {neighbors.length}</h2>
 {access===401?<a href="/login?redirect=%2Fresidency%2Fattic">登录后探访住户 →</a>:access===403?<p>达到「入心」等级后可探访。</p>:access===200&&!neighbors.length?<p>暂时还没有邻居公开星球。</p>:null}
 {neighbors.map(p=><button className="row" key={p.id} onClick={()=>travel(p.id)}>{p.name}　<small>{p.author}</small></button>)}
 <h2>探索星球</h2>{wild.map(p=><button className="row" key={p.id} onClick={()=>travel(p.id)}><i style={{background:'hsl('+p.hue+' 70% 65%)'}}/>{p.name}　<small>{terrain[p.terrain]}</small></button>)}</aside>}
 {draft&&<aside><button className="close" disabled={busy} onClick={()=>{D(null);M('')}}>取消</button><h2>设计我的星球</h2>
 <fieldset disabled={busy}><label>星球名称<input maxLength={24} value={draft.name} onChange={e=>update({name:e.target.value})}/></label>
 <label>地貌</label><div>{terrain.map((v,i)=><button key={v} aria-pressed={i===draft.terrain} onClick={()=>update({terrain:i})}>{v}</button>)}</div>
 <label>主色调<input type="range" min="0" max="359" value={draft.hue} onChange={e=>update({hue:+e.target.value})}/></label>
 <button onClick={()=>update({seed:Math.floor(Math.random()*1000000)})}>重绘地表</button> <button aria-pressed={draft.rings} onClick={()=>update({rings:!draft.rings})}>星环 {draft.rings?'开':'关'}</button>
 <label>卫星　{[0,1,2,3].map(n=><button key={n} aria-pressed={draft.moons===n} onClick={()=>update({moons:n})}>{n}</button>)}</label>
 <label>留给访客的话<textarea maxLength={120} rows={2} value={draft.story} onChange={e=>update({story:e.target.value})}/></label>
 {access===200?<><label><input type="checkbox" checked={draft.shared} onChange={e=>update({shared:e.target.checked})}/> 向驻地住户公开星球、昵称和留言</label><button className="warm" disabled={!draft.name.trim()} onClick={save}>保存星球</button></>:access===401?<a href="/login?redirect=%2Fresidency%2Fattic">当前为预览，登录后可创建 →</a>:<p>{access===403?'达到「入心」等级后可保存。':access===0?'正在读取星图…':'暂时无法保存'}</p>}
 {msg&&<p role="status">{msg}</p>}</fieldset></aside>}
 </main>
}
