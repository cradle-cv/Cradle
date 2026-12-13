'use client'
import {useEffect,useMemo,useRef,useState} from 'react'
import {labels} from './campKeys'
import {riceTab,autoFingerTab,riceShapes,rice,pageNumber,parse,meta,list,get,add,update,remove} from './campSongs'

function useUrls(files){
 const [urls,set]=useState([])
 useEffect(()=>{
   const a=files.map(f=>URL.createObjectURL(f))
   set(a)
   return ()=>a.forEach(u=>URL.revokeObjectURL(u))
 },[files])
 return urls
}
const now=()=>new Date().toISOString()
const empty=()=>({id:crypto.randomUUID(),title:'',chart:'',pages:[],layout:[],files:[],favorite:false,touched:now(),position:0})
const demo=()=>({...empty(),title:'米店',chart:rice})
function Originals({row,bar}){
 const urls=useUrls(row.files)
 const box=useRef()
 const [zoom,resize]=useState(100),[speed,roll]=useState(0)
 const pdf=row.pages[0]==='pdf'
 const linked=row.ricePages&&bar&&bar<=149
 const p=linked?Math.floor((bar-1)/56):0
 const ys=[[64,256,430,614,818,1021,1222,1426,1601],[0,166,338,510,706,908,1110,1315,1521],[0,193,363,540,712,885,1071]][p]
 const j=Math.floor((bar-1)%56/7)
 useEffect(()=>{
   if(!speed||linked)return
   const id=setInterval(()=>{if(box.current)box.current.scrollTop+=speed},80)
   return ()=>clearInterval(id)
 },[speed,linked])
 if(!urls.length)return null
 if(pdf)return <iframe title="原谱" src={urls[0]+'#view=FitH'} style={{width:'100%',height:'31dvh'}}/>
 if(linked&&ys&&urls[p])return <div style={{overflow:'hidden',aspectRatio:[691,674,706][p]+'/'+(ys[j+1]-ys[j]),background:'white'}}>
    <img src={urls[p]} alt={'原谱第 '+(p+1)+' 页'} style={{width:'100%',transform:'translateY(-'+ys[j]/ys.at(-1)*100+'%)'}}/>
 </div>
 return <><div className="cf-line"><button onClick={()=>resize(zoom===200?100:zoom+50)}>{zoom}%</button><button onClick={()=>roll((speed+1)%4)}>{speed?'滚谱 '+speed:'自动滚谱'}</button></div>
 <div className="cf-paper" ref={box}>{urls.map((u,i)=><img key={u} src={u} alt={'第 '+(i+1)+' 页'} style={{maxWidth:'none',width:zoom+'%'}}/>)}</div></>
}
// Syllables aligned to printed bars in the supplied three-page arrangement.
const verse=[
 ['三月的 烟雨飘 摇的 南方','你坐 在你 空空的 米店','你 一手拿着 苹果一手 拿着 命运','在寻找 自己的 香'],
 ['窗外的 人们匆 匆忙 忙','把眼 光丢 在潮湿 的路上','你 的舞步划 过空的 房 间','时光就 变成了 烟']
]
const refrain=['爱人 你可感到 明天已 经来 临','码头 上停着 我们的 船','我会洗 干净头发 爬上 桅杆','撑起 我们葡萄枝 嫩叶般的 家']
function words(step){
 const {bar,part}=step
 const n=bar>=83?bar-66:bar
 const repeated=part.startsWith('反复')
 if(bar<=16||bar>=50&&bar<=82)return {label:bar<=16?'前奏':'间奏',next:verse[0][0].replaceAll(' ','')}
 if(bar>=116)return {label:'尾奏',next:''}
 if(n===32)return {label:'反复 · 第二遍',next:verse[1][0].replaceAll(' ','')}
 const chorus=n>=33
 const lines=chorus?refrain:verse[Number(repeated)]
 const starts=chorus?[33,37,42,45]:[17,20,24,29]
 const j=starts.findLastIndex(b=>b<=n)
 const line=lines[j].split(' ')
 const index=Math.min(n-starts[j],line.length-1)
 if(index===0&&j>0&&starts[j-1]+lines[j-1].split(' ').length>n)line.unshift(lines[j-1].split(' ').at(-1)+'　')
 const next=lines[j+1]||(chorus?(bar<83?'间奏':'尾奏'):repeated?refrain[0]:verse[1][0])
 return {line,index,join:line[0].endsWith('　'),next:next.replaceAll(' ','')}
}
function Lyrics({step,size}){
 const {line,index,next,label,join}=words(step)
 return <div aria-label="随谱歌词" style={{textAlign:'center',padding:'6px 0',fontSize:Math.max(17,Math.min(32,size*.8)),lineHeight:1.5,color:'#ffefda',background:'#0e1519a6',borderRadius:10}}>
   <div>{line?line.map((v,k)=><span key={k} style={k===index||join&&k===1?{color:'#ffc075',fontWeight:700,textDecoration:'underline',textUnderlineOffset:4}:undefined}>{v}</span>):label}</div>
   {next&&<div style={{fontSize:'.76em',color:'#d1c6b5'}}>{next}</div>}
 </div>
}
function Play({capo,row,setSong,listener,api,size,leave,edit,uid,active}){
 const song=useMemo(()=>parse(row.chart,row.layout),[row])
 const {steps,keys}=song
 const riceSong=row.chart.trim()===rice.trim()
  const tab=useMemo(()=>steps.length?(riceSong?steps.map(riceTab):steps.map((step,index,all)=>autoFingerTab(step,index,all,meta(row.chart,'time')))):null,[steps,row.chart,riceSong])
 const strict=useRef(false)
 const [drill,setDrill]=useState(false)
 const initialTempo=Math.max(40,Math.min(180,Number(meta(row.chart,'tempo'))||75))
 const [bpm,setBpm]=useState(initialTempo),bpmRef=useRef(initialTempo)
 const [playing,setPlaying]=useState(false)
 const autoplay=useRef(false),playbackTimer=useRef(null),playbackPos=useRef({step:Math.max(0,Math.min(row.position,steps.length-1)),col:0})
 useEffect(()=>{bpmRef.current=bpm},[bpm])
 function stopAuto(){
   autoplay.current=false
   clearTimeout(playbackTimer.current)
   playbackTimer.current=null
   setPlaying(false)
 }
 useEffect(()=>()=>{autoplay.current=false;clearTimeout(playbackTimer.current)},[])
 const cursor=useRef({at:0,held:[]})
 const [hint,say]=useState('')
 function guide(){
   const {at,held}=cursor.current
   const step=steps[pos.current]
   if(tab)api.current?.guide?.({...step,cols:tab[pos.current],at,held})
 }
 const pos=useRef(Math.max(0,Math.min(row.position,steps.length-1)))
 const [i,show]=useState(pos.current),[original,view]=useState(false),[ok,mark]=useState(null)
 const [err,error]=useState('')
 const s=steps[i]
 function seek(to){
   stopAuto()
   pos.current=Math.max(0,Math.min(steps.length-1,to))
   playbackPos.current={step:pos.current,col:0}
   cursor.current={at:0,held:[]};say('');guide()
   show(pos.current);mark(null)
 }
 async function toggleAuto(){
   if(autoplay.current){stopAuto();return}
   if(!tab?.length||!steps.length)return
   try{
     const ready=await api.current?.audio?.()
     if(!ready||!api.current?.playStrings){say('音频尚未准备好，请再试一次。');return}
     autoplay.current=true;setPlaying(true)
     let stepIndex=playbackPos.current.step,colIndex=playbackPos.current.col
     const interval=()=>30000/Math.max(40,Math.min(180,bpmRef.current))
     const tick=()=>{
       if(!autoplay.current)return
       if(stepIndex>=steps.length){stopAuto();playbackPos.current={step:0,col:0};return}
       const cols=tab[stepIndex]||[]
       if(colIndex>=cols.length){stepIndex++;colIndex=0;playbackPos.current={step:stepIndex,col:0};playbackTimer.current=setTimeout(tick,interval());return}
       if(stepIndex!==pos.current){
         pos.current=stepIndex;show(stepIndex);cursor.current={at:0,held:[]};say('');mark(null)
       }
       cursor.current.at=colIndex
       guide()
       api.current?.playStrings?.(steps[stepIndex].c,cols[colIndex].map(n=>n.key))
       colIndex++
       if(colIndex>=cols.length){stepIndex++;colIndex=0}
       playbackPos.current={step:stepIndex,col:colIndex}
       playbackTimer.current=setTimeout(tick,interval())
     }
     cursor.current={at:0,held:[]};guide();tick()
   }catch{
     stopAuto();say('音频启动失败，请检查浏览器声音权限。')
   }
 }
 useEffect(()=>{
   if(!active||!steps.length)return
   let fade
   guide()
   setSong({tab:!!tab,shapes:riceSong?riceShapes:null,title:row.title,keys,capo:song.capo,first:steps[pos.current].c,exit:leave,jump:d=>seek(pos.current+d)})
   function check(a,name,strings){
     if(autoplay.current||a==='L'||a==='9')return
     const step=steps[pos.current]
     let good=name===step.c
     if(tab){
       const {at,held}=cursor.current
       const cols=tab[pos.current],col=cols[at]
       const todo=col.filter(n=>!held.includes(n.key)).map(n=>n.key)
       const hit=good&&strings.length===1&&todo.includes(strings[0])
       api.current?.light(strings,hit);mark(hit)
       clearTimeout(fade);fade=setTimeout(()=>mark(null),420)
       if(!strict.current){
         const sweep=a==='6'||a==='7'
         const note=hit||sweep&&good
         if(sweep){api.current?.light(strings,good);mark(good)}
         say(note?'':!good?'和弦提示：'+step.c:'弦序提示：'+todo.map(k=>6-k).join('+')+' 弦')
         if(!sweep&&hit&&todo.length>1)cursor.current={at,held:[...held,strings[0]]}
         else if(!sweep&&at+1<cols.length)cursor.current={at:at+1,held:[]}
         else {pos.current=(pos.current+1)%steps.length;playbackPos.current={step:pos.current,col:0};show(pos.current);cursor.current={at:0,held:[]}}
         guide()
         return
       }
       if(!hit){say(!good?'请换到 '+step.c:'请拨 '+todo.map(k=>6-k).join('+')+' 弦');return}
       say('')
       if(todo.length>1)cursor.current={at,held:[...held,strings[0]]}
       else if(at+1<cols.length)cursor.current={at:at+1,held:[]}
       else {pos.current=(pos.current+1)%steps.length;playbackPos.current={step:pos.current,col:0};show(pos.current);cursor.current={at:0,held:[]}}
       guide()
       return
     }
     api.current?.light(strings,good);mark(good)
     clearTimeout(fade);fade=setTimeout(()=>mark(null),420)
     if(good&&(a==='6'||a==='7'||a==='0')){
       pos.current=(pos.current+1)%steps.length;show(pos.current)
     }
   }
   if(tab)check.note=(name,key)=>name===steps[pos.current].c?tab[pos.current][cursor.current.at].find(n=>n.key===key)?.fret:null
   check.freePlay=true
   listener.current=check
   return ()=>{clearTimeout(fade);api.current?.guide?.(null);if(listener.current===check)listener.current=null;setSong(null)}
 },[active,song])
 useEffect(()=>{
   if(!active)return
   const persist=()=>update(uid,row.id,{position:pos.current,touched:now()}).catch(()=>error('进度未保存'))
   const timer=setTimeout(persist,1400)
   return ()=>clearTimeout(timer)
 },[i,active])
 useEffect(()=>{
   if(!active)return
   const flush=()=>update(uid,row.id,{position:pos.current,touched:now()}).catch(()=>{})
   window.addEventListener('pagehide',flush)
   return ()=>{window.removeEventListener('pagehide',flush);flush()}
 },[active])
 const from=Math.max(0,Math.min(i-1,steps.length-4))
 const section=steps.flatMap((v,k)=>k===0||v.part!==steps[k-1].part?[k]:[])
 return <>
   <div className="cf-line"><button onClick={leave}>‹ 曲库</button><span>{row.title}</span>
   <button onClick={()=>edit({...row,position:i,existing:true})}>编辑</button>
   {row.files.length>0&&s&&<button onClick={()=>view(!original)}>{original?'随谱':'原谱'}</button>}</div>
   {err&&<p>{err}</p>}
   {s&&<>
    {tab&&<div className="cf-line">
      {[false,true].map(v=><button key={String(v)} aria-pressed={v===drill} className={v===drill?'cb-gold':''} onClick={()=>{strict.current=v;setDrill(v);seek(pos.current)}}>{v?'逐音练习':'连续弹唱'}</button>)}
      <button className={playing?'cb-gold':''} aria-pressed={playing} onClick={toggleAuto}>{playing?'Ⅱ 暂停自动播放':'▶ 自动播放'}</button>
      <button onClick={()=>seek(0)} disabled={!playing&&i===0}>回到开头</button>
      <label style={{display:'inline-flex',alignItems:'center',gap:6,fontSize:12,whiteSpace:'nowrap'}}>速度 <input aria-label="自动播放速度 BPM" type="range" min="40" max="180" step="1" value={bpm} onChange={e=>setBpm(+e.target.value)} style={{width:86}}/> {bpm} BPM</label>
      <button onClick={()=>seek(steps.findIndex(v=>v.bar===17))}>从主歌开始</button>
    </div>}
    <div className="cf-line">
    {section.length>1&&<select aria-label="选择段落" value={section.filter(n=>n<=i).at(-1)} onChange={e=>{seek(+e.target.value);e.target.blur()}}>{section.map(n=><option key={n} value={n}>{steps[n].part||'起始'}</option>)}</select>}
    <small>{meta(row.chart,'time')}　{capo?'夹 '+capo+' 品　':''}{s.bar} / {steps.at(-1).bar} 小节</small></div>
    <div className={tab?'cb-follow':undefined}>
    {riceSong&&tab&&<Lyrics step={s} size={size}/>}
    <div className="cb-run" style={{'--note':size+'px'}}><button aria-label="上一步" onClick={()=>seek(i-1)}>‹</button>
    {steps.slice(from,from+4).map(({c,bar},k)=>{
     const page=Math.floor(keys.indexOf(c)/8)
     return <button key={k} aria-pressed={i===from+k} onClick={()=>seek(from+k)}><small>{bar}</small>{c}<small>{page?'X'+(page>1?page:'')+' · ':''}{song.shortcut(c)}</small></button>
    })}<button aria-label="下一步" onClick={()=>seek(i+1)}>›</button></div>
    </div>
    {tab?<p style={{color:ok===false?'#ff8277':ok?'#71e3a0':'inherit'}}>{ok===false?hint:ok?'✓ 拨对了':'按右侧弦序弹奏'}　{drill?'同列一起拨 · ␣ 空格':'␣ 空格拨六弦 · 6 / 7 扫弦'} · 小键盘0-5按图示拨弦 · P拇指 i食指 m中指 a无名指 · ← → 移动</p>:<p><b style={{color:ok==null?'inherit':ok?'#71e3a0':'#ff8277'}}>{ok==null?'自由练习':ok?'✓ 正确':'请换到 '+s.c}</b>　低音键或扫弦前进 · ← → 移动{keys.length>8?' · X 翻组':''}</p>}
   </>}
   {row.files.length>0&&<Originals row={row} bar={original?null:s?.bar}/>}
   {row.chart&&(!row.ricePages||original)&&<pre className="cf-paper" style={{fontSize:Math.max(15,size*.6),lineHeight:1.7}}>{row.chart}</pre>}
   {!!song.bad.length&&<p>尚未支持：{song.bad.join('、')}，请核对原谱。</p>}
 </>
}

function Editor({row,save,cancel,busy}){
 const [d,set]=useState(row),[msg,tell]=useState(''),[reading,read]=useState(false)
 const change=patch=>set(v=>({...v,...patch}))
 const {keys,order,bad}=useMemo(()=>parse(d.chart,d.layout),[d.chart,d.layout])
 function swap(i,j){const layout=keys.slice();[layout[i],layout[j]]=[layout[j],layout[i]];change({layout})}
 async function scan(){
   read(true);tell('正在载入英文识别…')
   let worker
   try{
    const {createWorker}=await import('tesseract.js')
    worker=await createWorker('eng')
    const parts=[]
    for(const [i,file] of d.files.entries()){
      tell('识别第 '+(i+1)+' 页…')
      const {data}=await worker.recognize(file)
      const raw=data.text.split('\n').map(line=>line.split(/\s+/).filter(v=>/^[A-G][#b]?(?:m|maj7|m7|5|6|7|sus2|sus4|add9)?$/.test(v)).join(' ')).filter(Boolean)
      parts.push(...raw)
    }
    if(parts.length)change({chart:parts.join('\n'),layout:[]})
    tell(parts.length?'已提取候选和弦，请对照原图修正顺序与反复。':'未识别到可靠和弦，可直接保存原图。')
   }catch{tell('识别不可用，可粘贴和弦或只保存图片。')}finally{read(false);worker?.terminate()}
 }
 return <>
 <div className="cf-line"><button disabled={busy||reading} onClick={cancel}>取消</button><input aria-label="曲名" placeholder="曲名" value={d.title} maxLength={140} onChange={e=>change({title:e.target.value})}/>
 <button className="cb-gold" disabled={busy||reading||!d.title.trim()||(!d.files.length&&!d.chart.trim())} onClick={()=>save({...d,title:d.title.trim(),layout:keys,position:d.chart===row.chart?d.position:0})}>保存并演奏</button></div>
 {d.files.length>0&&<><Originals row={d}/>
 <div className="cf-line"><small>{d.files.length} 份原稿</small>
 {d.pages[0]!=='pdf'&&!d.chart&&<button disabled={reading} onClick={scan}>试识别图片和弦</button>}
 {!row.existing&&d.files.length>1&&d.files.map((f,i)=><button key={i} disabled={!i||busy||reading} onClick={()=>{
    const files=d.files.slice(),pages=d.pages.slice()
    for(const a of [files,pages])[a[i],a[i-1]]=[a[i-1],a[i]]
    change({files,pages,ricePages:false})
 }}>{i?i+1+' 页前移':'第 1 页'}</button>)}</div></>}
 {msg&&<p role="status">{msg}</p>}
 <textarea aria-label="和弦谱" placeholder="粘贴和弦，如 C G Am F，或带 [C] 标记的歌词" value={d.chart} maxLength={150000} onChange={e=>change({chart:e.target.value,layout:[]})}/>
 <p>{order.length} 个和弦 · 点键位交换{keys.length>8?' · X 切换扩展组':''}</p>
 {bad.length>0&&<p>暂不能演奏：{bad.join('、')}。原文保留，随谱时跳过。</p>}
 <div className="cb-grid">{keys.map((c,i)=><label key={i}>{c||'空'}<select aria-label={(c||'空')+' 键位'} value={i} onChange={e=>swap(i,+e.target.value)}>{keys.map((other,j)=><option key={j} value={j}>{j>=8?'X'+Math.floor(j/8)+' ':''}{labels[j%8]}{i!==j&&other?' · '+other:''}</option>)}</select></label>)}</div>
 </>
}
export default function CampBook({capo,uid,active,setSong,api,listener,size,clip}){
 const [rows,fill]=useState([]),[song,play]=useState(null),[draft,edit]=useState(null),[q,search]=useState('')
 const [err,error]=useState(''),[busy,wait]=useState(false)
 async function task(fn){
   if(busy)return
   wait(true);error('')
   try{await fn()}catch(e){error(e.userMessage||'操作未完成，请检查网络或浏览器存储后重试。')}finally{wait(false)}
 }
 const refresh=async()=>fill(await list(uid))
 useEffect(()=>{if(active&&!song&&!draft)task(refresh)},[active,!!song,!!draft])
 function fail(userMessage){throw {userMessage}}
 async function intake(files){
   if(!files.length)return
   const d=empty()
   d.title=files[0].name.replace(/\.[^.]+$/,'').slice(0,140)
   const images=[]
   let text=false
   for(const f of files){
     const ext=f.name.split('.').pop().toLowerCase().replace(/^jpg$/,'jpeg')
     if(['txt','cho','chordpro','tab','pro'].includes(ext)){
       if(text||f.size>150000)fail('每首可附一份 150 KB 以内的文字谱。')
       text=true;d.chart=await f.text();d.title=meta(d.chart,'title')||d.title
     }else{
       if(!['png','jpeg','webp','pdf'].includes(ext)||f.size>20971520)fail('原稿支持 PNG、JPEG、WebP 或 PDF，每份最大 20 MB。')
       images.push({f,ext})
     }
   }
   if(images.length>1&&images.some(x=>x.ext==='pdf'))fail('一次请选择一份 PDF 或多张图片。')
   if(images.length===3){
     for(const v of images)v.n=await pageNumber(v.f)
     if(new Set(images.map(v=>v.n)).size===3&&images.every(v=>v.n>=0)){
       images.sort((a,b)=>a.n-b.n);d.ricePages=true
       if(!text){d.chart=rice;d.title='米店'}
     }
   }
   d.files=images.map(v=>v.f);d.pages=images.map(v=>v.ext)
   edit(d)
 }
 async function save(d){
   const {files,ricePages,existing,...data}=d
   data.touched=now()
   if(song){
     const {title,chart,layout,position,touched}=data
     await update(uid,d.id,{title,chart,layout,position,touched})
   }else await add(uid,data,files)
   play({...data,files,ricePages});edit(null)
 }
 async function open(id){
   const row=await get(uid,id)
   if(row.files.length===3)row.ricePages=(await Promise.all(row.files.map(pageNumber))).join()==='0,1,2'
   play(row)
 }
 return <div className="cb">
 {err&&<p role="alert">{err}</p>}{busy&&<small>处理中…</small>}
 {draft?<Editor row={draft} save={d=>task(()=>save(d))} cancel={()=>edit(null)} busy={busy}/>:song?
 <Play capo={capo} row={song} {...{active,setSong,api,listener,size,uid,edit}} leave={()=>play(null)}/>:<>
 <div className="cf-line">
 <label>＋ 导入曲谱<input type="file" multiple aria-label="导入曲谱" disabled={busy} accept=".pdf,.jpg,.jpeg,.png,.webp,.txt,.tab,.cho,.pro,.chordpro" onChange={e=>{const files=Array.from(e.target.files);e.target.value='';task(()=>intake(files))}}/></label>
 <button onClick={()=>edit(empty())}>粘贴曲谱</button>
 {clip&&<button onClick={()=>edit({...empty(),title:'扒谱草稿',chart:clip()})}>保存扒谱和弦</button>}
 <small>个人云端</small></div>
 <p>同一首可多选图片，附一份文字谱。</p>
 {rows.length>3&&<input aria-label="搜索曲目" placeholder="搜索曲目" value={q} onChange={e=>search(e.target.value)}/>}
 {rows.filter(v=>v.title.toLowerCase().includes(q.toLowerCase())).sort((a,b)=>Number(b.favorite)-Number(a.favorite)||b.touched.localeCompare(a.touched)).map(v=><div className="cb-row" key={v.id}>
 <button aria-label={'收藏 '+v.title} aria-pressed={v.favorite} onClick={()=>task(async()=>{await update(uid,v.id,{favorite:!v.favorite});await refresh()})}>{v.favorite?'★':'☆'}</button>
 <button onClick={()=>task(()=>open(v.id))}>{v.title}</button>
 <button onClick={()=>task(async()=>{if(confirm('从我的曲谱删除《'+v.title+'》及其原稿？')){await remove(uid,v.id);await refresh()}})}>删除</button></div>)}
 {!q&&!rows.some(v=>v.title==='米店')&&<div className="cb-row"><small>示例</small><button onClick={()=>edit(demo())}>米店　<small>3/4 · 夹 2 品 · 8 和弦</small></button><span>›</span></div>}
 </>}
 </div>
}
