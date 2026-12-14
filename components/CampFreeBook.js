'use client'
import {useState,useEffect,useMemo,useRef} from 'react'
import {voicing} from './campKeys'
import {parse,meta,list,get,add,update,remove} from './campSongs'

const classics=[
 {
  "title": "Amazing Grace",
  "lang": "EN",
  "artist": "John Newton · Traditional",
  "time": "3/4",
  "bpm": 76,
  "key": "G",
  "pattern": "waltz",
  "source": "https://www.loc.gov/collections/amazing-grace/articles-and-essays/dissemination-of-amazing-grace.html/",
  "sections": [
   [
    "Verse 1",
    [
     "[G]Amazing grace, how [C]sweet the [G]sound | [G]That saved a wretch like [D]me |",
     "[G]I once was lost, but [C]now am [G]found | [Em]Was blind, but [D]now I [G]see |"
    ]
   ],
   [
    "Verse 2",
    [
     "[G]'Twas grace that taught my [C]heart to [G]fear | [G]And grace my fears re[D]lieved |",
     "[G]How precious did that [C]grace ap[G]pear | [Em]The hour I [D]first be[G]lieved |"
    ]
   ],
   [
    "Verse 3",
    [
     "[G]Through many dangers, [C]toils and [G]snares | [G]I have already [D]come |",
     "[G]'Tis grace hath brought me [C]safe thus [G]far | [Em]And grace will [D]lead me [G]home |"
    ]
   ],
   [
    "Verse 4",
    [
     "[G]The Lord has promised [C]good to [G]me | [G]His word my hope se[D]cures |",
     "[G]He will my shield and [C]portion [G]be | [Em]As long as [D]life en[G]dures |"
    ]
   ]
  ]
 },
 {
  "title": "Auld Lang Syne",
  "lang": "EN",
  "artist": "Robert Burns · Traditional",
  "time": "4/4",
  "bpm": 80,
  "key": "G",
  "pattern": "folk",
  "source": "https://en.wikisource.org/wiki/Auld_Lang_Syne_(Burns)",
  "sections": [
   [
    "Verse 1",
    [
     "[G]Should auld acquaintance [D]be forgot | [G]And never brought to [C]mind |",
     "[G]Should auld acquaintance [D]be forgot | [Em]And days o' [D]auld lang [G]syne |"
    ]
   ],
   [
    "Chorus",
    [
     "[G]For auld lang [D]syne, my dear | [G]For auld lang [C]syne |",
     "[G]We'll tak a cup o' [D]kindness yet | [Em]For auld [D]lang [G]syne |"
    ]
   ],
   [
    "Verse 2",
    [
     "[G]And surely ye'll be [D]your pint-stowp | [G]And surely I'll be [C]mine |",
     "[G]And we'll tak a cup o' [D]kindness yet | [Em]For auld [D]lang [G]syne |"
    ]
   ],
   [
    "Verse 3",
    [
     "[G]We twa hae run about the [D]braes | [G]And pou'd the gowans [C]fine |",
     "[G]But we've wander'd mony a [D]weary fit | [Em]Sin' auld [D]lang [G]syne |"
    ]
   ],
   [
    "Verse 4",
    [
     "[G]We twa hae paidl'd in the [D]burn | [G]Frae morning sun till [C]dine |",
     "[G]But seas between us [D]braid hae roar'd | [Em]Sin' auld [D]lang [G]syne |"
    ]
   ],
   [
    "Verse 5",
    [
     "[G]And there's a hand, my [D]trusty fiere | [G]And gie's a hand o' [C]thine |",
     "[G]And we'll tak a right gude-[D]willie waught | [Em]For auld [D]lang [G]syne |"
    ]
   ]
  ]
 },
 {
  "title": "さくら さくら",
  "lang": "JA",
  "artist": "日本伝統曲",
  "time": "4/4",
  "bpm": 68,
  "key": "Am",
  "pattern": "pinch",
  "source": "https://ja.wikisource.org/wiki/さくらさくら",
  "sections": [
   [
    "歌",
    [
     "[Am]さくら　さくら | [E7]野山も里も |",
     "[Am]見わたすかぎり | [Dm]かすみか雲か |",
     "[Am]朝日ににおう | [E7]さくら　さくら |",
     "[Am]花ざかり |"
    ]
   ],
   [
    "別歌詞",
    [
     "[Am]さくら　さくら | [E7]弥生の空は |",
     "[Am]見わたすかぎり | [Dm]かすみか雲か |",
     "[Am]匂いぞ出ずる | [E7]いざや　いざや |",
     "[Am]見にゆかん |"
    ]
   ]
  ]
 },
 {
  "title": "荒城の月",
  "lang": "JA",
  "artist": "土井晩翠 / 滝廉太郎",
  "time": "4/4",
  "bpm": 68,
  "key": "Am",
  "pattern": "ballad",
  "source": "https://ja.wikisource.org/wiki/荒城の月",
  "sections": [
   [
    "一",
    [
     "[Am]春高楼の花の宴 | [Dm]めぐる盃 [Am]影さして |",
     "[Am]千代の松が枝 [Dm]分け出でし | [E7]昔の光 [Am]今いずこ |"
    ]
   ],
   [
    "二",
    [
     "[Am]秋陣営の霜の色 | [Dm]鳴きゆく雁の [Am]数見せて |",
     "[Am]植うる剣に [Dm]照りそいし | [E7]昔の光 [Am]今いずこ |"
    ]
   ],
   [
    "三",
    [
     "[Am]今荒城の夜半の月 | [Dm]変わらぬ光 [Am]誰がためぞ |",
     "[Am]垣に残るは [Dm]ただ葛 | [E7]松に歌うは [Am]ただ嵐 |"
    ]
   ],
   [
    "四",
    [
     "[Am]天上影は変わらねど | [Dm]栄枯は移る [Am]世の姿 |",
     "[Am]写さんとてか [Dm]今もなお | [E7]ああ荒城の [Am]夜半の月 |"
    ]
   ]
  ]
 },
 {
  "title": "送别",
  "lang": "ZH",
  "artist": "李叔同 / J. P. Ordway",
  "time": "4/4",
  "bpm": 76,
  "key": "C",
  "pattern": "ballad",
  "sections": [
   [
    "第一段",
    [
     "[C]长亭外，[F]古道边 | [C]芳草碧连[G]天 |",
     "[C]晚风拂柳[F]笛声残 | [G7]夕阳山外[C]山 |"
    ]
   ],
   [
    "第二段",
    [
     "[Am]天之涯，[Em]地之角 | [F]知交半零[G]落 |",
     "[C]一壶浊酒[F]尽余欢 | [G7]今宵别梦[C]寒 |"
    ]
   ],
   [
    "尾声",
    [
     "[C]长亭外，[F]古道边 | [C]芳草碧连[G]天 |",
     "[C]晚风拂柳[F]笛声残 | [G7]夕阳山外[C]山 |"
    ]
   ]
  ]
 },
 {
  "title": "茉莉花",
  "lang": "ZH",
  "artist": "江苏传统民歌 · 旧词选段",
  "time": "2/4",
  "bpm": 84,
  "key": "C",
  "pattern": "light",
  "source": "https://globalfolksongbook.com/songbook",
  "sections": [
   [
    "第一段",
    [
     "[C]好一朵茉莉花 | [G]好一朵茉莉[C]花 |",
     "[F]满园花草也香不过[C]它 | [Am]我有心采一朵戴 |",
     "[G7]又怕看花的人[C]骂 |"
    ]
   ],
   [
    "第二段",
    [
     "[C]好一朵茉莉花 | [G]好一朵茉莉[C]花 |",
     "[F]茉莉花开雪也白不过[C]它 | [Am]我有心采一朵戴 |",
     "[G7]又怕旁人笑[C]话 |"
    ]
   ]
  ]
 }
]
const langNames={EN:'英文',JA:'日文',ZH:'中文'}
const toChart=s=>['{mode: free}','{title: '+s.title+'}','{artist: '+s.artist+'}','{key: '+s.key+'}','{time: '+s.time+'}','{tempo: '+s.bpm+'}','{capo: 0}','{pattern: '+s.pattern+'}',...s.sections.flatMap(([part,lines])=>['{comment: '+part+'}',...lines])].join('\n')
const builtins=classics.map((s,i)=>({...s,id:'classic-'+i,chart:toChart(s),builtin:true}))
function rowsOf(chart){
 let part='主歌'
 return chart.split(/\r?\n/).flatMap(line=>{
  const section=meta(line,'comment')||meta(line,'c')
  if(section){part=section;return []}
  const clean=line.replace(/\{[^}]*\}/g,'').trim()
  if(!clean)return []
  const cells=clean.split('|').filter(s=>s.trim()).map(cell=>{
    const bits=cell.trim().split(/(\[[A-G][^\]]*\])/g).filter(Boolean),items=[]
    for(const bit of bits){if(/^\[[A-G]/.test(bit))items.push({chord:bit.slice(1,-1),lyric:''});else if(items.length)items[items.length-1].lyric+=bit;else items.push({chord:'',lyric:bit})}
    return items
  })
  return cells.length?[{part,cells}]:[]
 })
}
const rhythmPatterns={waltz:['B',3,4,5,4,3],folk:['B',3,4,3,5,3,4,3],pinch:['B',4,3,4,'B',5,3,4],ballad:['B',3,4,5,'B',3,4,5],light:['B',3,4,3]}
const handNames={0:'P',1:'P',2:'P',3:'i',4:'m',5:'a'}
function patternFor(name,time,style){
 const notes=voicing(name)?.notes||[],valid=notes.map((n,i)=>n?i:null).filter(i=>i!==null),bass=valid[0]??0
 const count=Math.max(2,Math.min(16,(Number(time.split('/')[0])||4)*(time.endsWith('/8')?1:2)))
 const base=rhythmPatterns[style]||['B',3,4,3,5,3,4,3]
 return Array.from({length:count},(_,i)=>{const k=base[i%base.length];return k==='B'?bass:valid.includes(k)?k:(valid.at(-1)??bass)})
}
function readGeometry(){
 try{const x=JSON.parse(localStorage.getItem('cf.free.window.v1'));if(x&&['x','y','w','h'].every(k=>Number.isFinite(x[k])))return x}catch{}
 return {x:24,y:Math.min(150,window.innerHeight*.16),w:Math.min(520,window.innerWidth-20),h:Math.min(520,window.innerHeight*.72)}
}
function clampGeometry(v){
 const W=window.innerWidth,H=window.innerHeight
 const w=Math.max(Math.min(260,W-12),Math.min(W-12,v.w)),h=Math.max(Math.min(210,H-12),Math.min(H-12,v.h))
 return {w,h,x:Math.max(0,Math.min(W-w,v.x)),y:Math.max(0,Math.min(H-h,v.y))}
}
export default function FreeBook({uid,api,controls,setSong,capo,close}){
 const [geo,setGeo]=useState(null),[catalog,setCatalog]=useState([]),[selected,setSelected]=useState(null)
 const [lang,setLang]=useState('all'),[query,setQuery]=useState(''),[mode,setMode]=useState('follow'),[line,setLine]=useState(0)
 const [playing,setPlaying]=useState(false),[bpm,setBpm]=useState(76),[size,setSize]=useState(18)
 const [chosen,chooseChord]=useState(''),[patternMode,setPatternMode]=useState('song'),[draft,setDraft]=useState(null),[busy,setBusy]=useState(false),[msg,setMsg]=useState('')
 const move=useRef(null),panel=useRef(null),songRef=useRef(null),lineRef=useRef(null)
 const refresh=async()=>setCatalog(await list(uid,'free'))
 useEffect(()=>{setGeo(clampGeometry(readGeometry()));refresh().catch(()=>setMsg('私人曲库暂时无法读取'));const resize=()=>setGeo(v=>v&&clampGeometry(v));window.addEventListener('resize',resize);return()=>window.removeEventListener('resize',resize)},[uid])
 useEffect(()=>{if(geo)try{localStorage.setItem('cf.free.window.v1',JSON.stringify(geo))}catch{}},[geo])
 const lines=useMemo(()=>selected?rowsOf(selected.chart):[],[selected])
 const song=useMemo(()=>selected?parse(selected.chart,[]):null,[selected])
 const time=selected?meta(selected.chart,'time')||'4/4':'4/4'
 const style=selected?meta(selected.chart,'pattern')||'ballad':'ballad'
 function seek(v){setLine(i=>Math.max(0,Math.min(lines.length-1,typeof v==='function'?v(i):v)))}
 useEffect(()=>{
  if(!selected||!song?.steps.length)return
  const first=song.steps[0].c
  chooseChord(first)
  setSong({title:selected.title,tab:true,free:true,keys:song.keys,capo:song.capo,first,exit:()=>setSelected(null),jump:d=>setLine(i=>Math.max(0,Math.min(lines.length-1,i+d)))})
  return()=>setSong(null)
 },[selected,song,setSong,lines.length])
 useEffect(()=>{if(selected){setLine(0);setPlaying(false);setBpm(Math.max(40,Math.min(180,Number(meta(selected.chart,'tempo'))||76))) }},[selected])
 useEffect(()=>{
  if(!playing||!selected||mode!=='follow')return
  if(line>=lines.length-1){setPlaying(false);return}
  const beats=(Number(time.split('/')[0])||4)*(time.endsWith('/8')?.5:1)
  const timer=setTimeout(()=>setLine(i=>Math.min(lines.length-1,i+1)),Math.max(350,lines[line].cells.length*beats*60000/bpm))
  return()=>clearTimeout(timer)
 },[playing,selected,mode,line,lines,time,bpm])
 useEffect(()=>{if(mode==='follow')lineRef.current?.scrollIntoView({block:'nearest',behavior:'smooth'})},[line,mode])
 async function open(row){setMsg('');setDraft(null);if(row.builtin){setSelected(row);return}setBusy(true);try{setSelected(await get(uid,row.id))}catch{setMsg('曲谱读取失败')}finally{setBusy(false)}}
 async function saveDraft(){
  const title=draft.title.trim(),raw=draft.chart.trim();if(!title||!raw)return
  const chart='{mode: free}\n'+raw.replace(/^\{mode:\s*free\}\s*/i,'')
  if(!parse(chart).steps.length){setMsg('请使用 [C]歌词 这样的和弦标记，至少一个有效和弦。');return}
  const data={id:draft.id||crypto.randomUUID(),title,chart,pages:[],layout:[],favorite:false,position:0,touched:new Date().toISOString()}
  setBusy(true)
  try{if(draft.id)await update(uid,draft.id,{title,chart,touched:data.touched});else await add(uid,data,[]);setSelected({...data,files:[]});setDraft(null);await refresh();setMsg('已保存到私人云端曲库')}catch{setMsg('保存失败，请重试')}finally{setBusy(false)}
 }
 function startDrag(e,kind){if(e.button!==0||!geo)return;e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);move.current={kind,x:e.clientX,y:e.clientY,geo}}
 function drag(e){const m=move.current;if(!m)return;const dx=e.clientX-m.x,dy=e.clientY-m.y;setGeo(clampGeometry(m.kind==='move'?{...m.geo,x:m.geo.x+dx,y:m.geo.y+dy}:{...m.geo,w:m.geo.w+dx,h:m.geo.h+dy}))}
 function endDrag(){move.current=null}
 async function audition(chord,pattern){if(!voicing(chord)){setMsg('暂不支持 '+chord);return}chooseChord(chord);controls.current?.(chord);try{if(!await api.current?.audition?.(chord,pattern,capo))setMsg('音频尚未准备好')}catch{setMsg('试听失败')}}
 const row=lines[line],activeChord=chosen||song?.steps[0]?.c||'C'
 const universal=time==='3/4'?'waltz':time==='2/4'?'light':'folk'
 const digits=patternFor(activeChord,time,patternMode==='song'?style:universal)
 const shown=[...builtins,...catalog].filter(v=>(lang==='all'||v.lang===lang||lang==='mine'&&!v.builtin)&&v.title.toLowerCase().includes(query.toLowerCase()))
 function renderLine(v,i){return <div key={i} ref={i===line?lineRef:null} className={'cff-line '+(i===line?'cff-current':'')} onClick={()=>{setPlaying(false);seek(i)}}>
  {(i===0||lines[i-1].part!==v.part)&&<div className="cff-part">{v.part}</div>}
  <div className="cff-words">{v.cells.map((cell,j)=><div key={j} className="cff-bar">{cell.map((item,k)=><span key={k} className="cff-word">{item.chord?<button title={'试听 '+item.chord} onClick={e=>{e.stopPropagation();seek(i);audition(item.chord)}}>{item.chord}</button>:<span className="cff-empty"/>}<span>{item.lyric||'　'}</span></span>)}</div>)}</div>
 </div>}
 if(!geo)return null
 return <aside ref={panel} className="cff-window" style={{left:geo.x,top:geo.y,width:geo.w,height:geo.h}} aria-label="自由谱浮动窗口">
 <header className="cff-header"><div className="cff-drag" onPointerDown={e=>startDrag(e,'move')} onPointerMove={drag} onPointerUp={endDrag} onPointerCancel={endDrag}>⠿ 自由谱 {selected?' · '+selected.title:''}</div><button title="恢复窗口位置" onClick={()=>setGeo(clampGeometry({x:20,y:70,w:520,h:520}))}>复位</button><button aria-label="关闭自由谱" onClick={close}>×</button></header>
 <div className="cff-body">
 {msg&&<small role="status">{msg}</small>}
 {draft?<><div className="cff-controls"><button onClick={()=>setDraft(null)}>取消</button><input aria-label="自由谱曲名" placeholder="曲名" value={draft.title} onChange={e=>setDraft({...draft,title:e.target.value})}/><button disabled={busy} onClick={saveDraft}>保存</button></div><textarea aria-label="自由谱歌词及和弦" placeholder={'{time: 4/4}\n{tempo: 76}\n{comment: 主歌}\n[C]歌词 [G]下一句 |'} value={draft.chart} onChange={e=>setDraft({...draft,chart:e.target.value})}/></>:!selected?<><p className="cff-sub">经典弹唱 · 自由练习 · 没有正确或错误判定</p><div className="cff-controls"><button onClick={()=>setDraft({title:'',chart:''})}>＋ 粘贴自由谱</button><input aria-label="搜索自由谱" placeholder="搜索曲名" value={query} onChange={e=>setQuery(e.target.value)}/></div><div className="cff-controls">{[['all','全部'],['EN','英文'],['JA','日文'],['ZH','中文'],['mine','私人']].map(([id,label])=><button key={id} aria-pressed={lang===id} onClick={()=>setLang(id)}>{label}</button>)}</div>{shown.map(v=><button key={v.id} className="cff-song" onClick={()=>open(v)}><span>{v.title}</span><small>{v.builtin?langNames[v.lang]+' · '+v.artist:'私人曲谱'}</small></button>)}</>:<>
 <div className="cff-controls"><button onClick={()=>{setSelected(null);setPlaying(false)}}>‹ 曲库</button><button onClick={()=>{setDraft({id:selected.builtin?null:selected.id,title:selected.title,chart:selected.chart});setPlaying(false)}}>{selected.builtin?'另存编辑':'编辑'}</button>{!selected.builtin&&<button onClick={async()=>{if(confirm('删除这首自由谱？'))try{await remove(uid,selected.id);setSelected(null);await refresh()}catch{setMsg('删除失败')}}}>删除</button>}<button onClick={()=>setSize(v=>Math.max(12,v-2))}>A−</button><button onClick={()=>setSize(v=>Math.min(34,v+2))}>A＋</button></div>
 <small>{meta(selected.chart,'key')||'自定调'} · {time} · Capo {capo} · {selected.builtin?'简易弹唱编配，非录音逐音谱':'私人曲谱'}</small>
 <div className="cff-controls"><button aria-pressed={mode==='follow'} onClick={()=>setMode('follow')}>随谱歌词</button><button aria-pressed={mode==='full'} onClick={()=>{setPlaying(false);setMode('full')}}>完整分段</button><button disabled={mode!=='follow'} aria-pressed={playing} onClick={()=>{if(line>=lines.length-1)setLine(0);setPlaying(v=>!v)}}>{playing?'暂停滚动':'自动随谱'}</button></div>
 <div className="cff-controls"><button onClick={()=>{setPlaying(false);seek(i=>i-1)}}>上一行</button><span>{line+1} / {lines.length}</span><button onClick={()=>{setPlaying(false);seek(i=>i+1)}}>下一行</button><label>速度 <input aria-label="随谱速度" type="range" min="40" max="180" value={bpm} onChange={e=>setBpm(+e.target.value)}/> {bpm}</label></div>
 <div className="cff-sheet" style={{fontSize:size}}>{mode==='full'?lines.map(renderLine):lines.slice(Math.max(0,line-1),Math.min(lines.length,line+2)).map((v,i)=>renderLine(v,Math.max(0,line-1)+i))}</div>
 <section className="cff-teach"><b>右手指法 · {activeChord}</b><div className="cff-controls"><button aria-pressed={patternMode==='universal'} onClick={()=>setPatternMode('universal')}>万用分解</button><button aria-pressed={patternMode==='song'} onClick={()=>setPatternMode('song')}>歌曲适用指法</button><button onClick={()=>audition(activeChord,digits)}>试听</button></div><div className="cff-digits">{digits.map((n,i)=><span key={i}><b>{n}</b><small>{handNames[n]} · {6-n}弦</small></span>)}</div><small>数字为小键盘键位；P 拇指、i 食指、m 中指、a 无名指。试听为示范编配，不判分。点歌词上方和弦可听其音色。</small></section>
 {selected.source&&<a href={selected.source} target="_blank" rel="noreferrer" className="cff-source">作品参考</a>}
 </>}
 </div><div className="cff-resize" role="button" tabIndex={0} aria-label="调整自由谱窗口大小，方向键微调" onPointerDown={e=>startDrag(e,'resize')} onPointerMove={drag} onPointerUp={endDrag} onPointerCancel={endDrag} onKeyDown={e=>{if(!e.key.startsWith('Arrow'))return;e.preventDefault();e.stopPropagation();setGeo(v=>clampGeometry({...v,w:v.w+(e.key==='ArrowRight'?20:e.key==='ArrowLeft'?-20:0),h:v.h+(e.key==='ArrowDown'?20:e.key==='ArrowUp'?-20:0)}))}}>◢</div>
 <style>{`
 .cff-window{position:fixed;z-index:7;background:linear-gradient(135deg,#101c20f7,#201916f7);border:1px solid #eecf925c;border-radius:15px;box-shadow:0 18px 52px #0009;color:#ffead1;display:flex;flex-direction:column;overflow:hidden;box-sizing:border-box;font-family:system-ui,sans-serif}
 .cff-header{display:flex;align-items:center;border-bottom:1px solid #ffdf9b27;padding:3px 8px;background:#ffffff06;gap:4px;flex:none}.cff-drag{flex:1;cursor:grab;touch-action:none;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:600;user-select:none}.cff-header button,.cff-controls button{font-size:12px;min-height:28px!important;padding:3px 7px!important;border:1px solid #ffdda52d;border-radius:6px}.cff-header button:last-child{font-size:20px;border:0}.cff-body{padding:10px 12px 25px;overflow:auto;flex:1;min-height:0;scrollbar-width:thin}.cff-controls{display:flex;align-items:center;gap:5px;flex-wrap:wrap;margin:6px 0}.cff-controls input:not([type=range]),.cff-body textarea{background:#ffffff0a;border:1px solid #ffdda53d;border-radius:6px;color:inherit;min-width:0;padding:7px;flex:1}.cff-body textarea{width:100%;height:220px;box-sizing:border-box}.cff-controls label{font-size:11px;display:flex;align-items:center;gap:4px}.cff-controls input[type=range]{width:65px;accent-color:#f2b56b}.cff-sub{font-size:12px;color:#d4bda5}.cff-song{display:flex;flex-direction:column;align-items:start;width:100%;text-align:left;border-bottom:1px solid #ffffff15!important;padding:9px 4px!important}.cff-song span{font:600 16px Georgia,serif}.cff-song small,.cff-body small{color:#d4c0ac;font-size:11px}.cff-sheet{margin:10px 0;line-height:1.5}.cff-line{padding:8px 5px;border-radius:8px;opacity:.7;cursor:pointer}.cff-line.cff-current{background:#ffbf6320;opacity:1}.cff-part{font-size:.67em;color:#d9b37d;letter-spacing:.08em;margin-bottom:3px}.cff-words{display:flex;flex-wrap:wrap;gap:5px 12px}.cff-bar{display:flex;flex-wrap:wrap;align-items:end;gap:0 3px;border-right:1px solid #ffdda52b;padding-right:5px}.cff-word{display:inline-flex;flex-direction:column;align-items:start;white-space:pre-wrap}.cff-word button{color:#ffc374!important;font:700 .76em monospace;padding:0 2px!important;min-height:19px!important}.cff-empty{height:19px}.cff-teach{border-top:1px solid #ffdda52b;padding-top:8px}.cff-digits{display:flex;gap:5px;flex-wrap:wrap;margin:7px 0}.cff-digits>span{background:#ffffff0c;border:1px solid #ffd59a30;border-radius:6px;min-width:28px;padding:4px;text-align:center}.cff-digits b{display:block;color:#ffd18f;font:600 19px monospace}.cff-digits small{font-size:10px}.cff-resize{position:absolute;bottom:0;right:0;width:23px;height:23px;text-align:center;cursor:nwse-resize;touch-action:none;color:#ffc484;user-select:none}.cff-source{font-size:11px;color:#d3aa76}
 `}</style>
 </aside>
}
