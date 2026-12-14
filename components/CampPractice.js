'use client'
import {labels} from './campKeys'
import {useEffect,useRef,useState} from 'react'

const grip={C:'W',Dm:'WD',Em:'D',F:'SD',G:'S',Am:'AS',Bm:'A',Cm:'WA',Cmaj7:'⇧W',Dm7:'⇧WD',Em7:'⇧D',Fmaj7:'⇧SD',G7:'⇧S',Am7:'⇧AS',Bm7:'⇧A',Cm7:'⇧WA'}
const signs={'6':'↓','7':'↑','9':'止','.':'休'}
const category=['左手','右手','合练']
const lessons=[]
function lesson(hand,title,tip,bpm,chords,pattern='',sub=1,beats=4){
  const steps=[]
  for(const chord of chords.split(' ')){
    for(const action of (pattern||'L'))steps.push({chord,action})
  }
  lessons.push({hand,title,tip,bpm,steps,sub,beats,chords:chords.split(' ')})
}
lesson(0,'四个方向','先松开上一个键，再按下一个。只换和弦，右手休息。',54,'C F G Am C G F C')
lesson(0,'两指落位','两键按下要有重叠。松开后和弦会保留，别一直攥着。',48,'Dm Em Bm Cm Dm Em Bm Cm')
lesson(0,'共同指','先练 F（SD）与 Dm（WD）的方向切换，再练 G（S）与 Em（D）。',52,'F Dm F Cm G Em G Dm')
lesson(0,'顺阶听感','先听示范。记住从明亮到柔和，再回到 C 的感觉。',58,'C Dm Em F G Am G C')
lesson(0,'松开 Shift','⇧ 表示按住 Shift。先按方向键，再按 Shift。下一拍松开 Shift 并换方向。',52,'C Cmaj7 F Fmaj7 Am Am7 G G7')
lesson(0,'爵士的回家路','持续按住 Shift，练习二级、五级、一级。切换斜向时先松开方向键。',46,'Dm7 G7 Cmaj7 Am7 Dm7 G7 Cmaj7 Fmaj7')
lesson(1,'拇指与高音','固定 Em。0 弹低音，3、4、5 依次弹三、二、一弦。先不看小键盘。',56,'Em Em','0345')
lesson(1,'逐弦往返','从低到高再折返，尽量使每个音的间隔一致。',52,'Em Em','0123454321',2,5)
lesson(1,'四拍下扫','每拍按一次 6 下扫。听清第一拍的高音提示。',66,'Em Em','6666')
lesson(1,'八分上下扫','正拍下扫 6，反拍上扫 7。边弹边念一、和、二、和。',54,'Em Em','67676767',2)
lesson(1,'空过第三拍','下、空、下、上、空、上、下、上。空拍时让余音继续响。',50,'Em Em','6.67.767',2)
lesson(1,'切断余音','右手下扫，右手按 9 截断。和自然延音对比听。',60,'Em Em','69696969',2)
lesson(1,'分解和弦','0、3、4、3、5、3、4、3。低音稳住，高音往返。',56,'Em Em','03435343',2)
lesson(1,'三拍摇摆','每小节第一拍拨低音，第二、三拍轻扫。数一二三。',64,'Em Em Em Em','067',1,3)
lesson(2,'一拍一换','每次先换和弦，再下扫。右手落下的瞬间才判断和弦。',46,'C G Am F C G F C','6')
lesson(2,'低音带扫弦','0 会随和弦选择最低有效音。听低音如何连接四个和弦。',60,'C Am F G','0667')
lesson(2,'三拍小夜曲','第一个音落在低音弦，接着从三弦拨到一弦再回来。',52,'C Am Dm G','034543',2,3)
lesson(2,'民谣分解','左手提前想好下一小节，最后一个音弹完再换和弦。',54,'C G Am F','03435343',2)
lesson(2,'篝火切分','第三拍手继续摆动但不触弦。下一次上扫不要迟。',58,'C G Am F','6.67.767',2)
lesson(2,'七和弦夜曲','按住 Shift，低音接轻扫。最后落在 Cmaj7，听它自然消散。',52,'Dm7 G7 Cmaj7 Am7 Dm7 G7 Cmaj7','0367')
function label(s){
  if(s.action==='L')return grip[s.chord]
  return signs[s.action]||s.action
}
function hint(s,gripMap=grip){
  return s.action==='L'?s.chord+' · '+gripMap[s.chord]:s.action==='.'?'留空':s.action==='9'?'9 止音':s.chord+' · '+s.action+' '+(signs[s.action]||'拨')
}
function match(hand,s,action,chord){
  if(hand===0)return action==='L'&&s.chord===chord
  return s.action===action&&(hand===1||chord===s.chord)
}
function judge(run,action,chord,now){
  const {lesson:l,start,period,marks}=run
  if((action==='L')!==(l.hand===0))return
  const pos=(now-start)/period
  const i=Math.round(pos),s=l.steps[i]
  if(!s||pos<-.45)return
  const delta=Math.round((pos-i)*period)
  const good=match(l.hand,s,action,chord)
  const inTime=Math.abs(delta)<=Math.min(185,period*.42)
  // 斜向和弦会先产生一次短暂的单键，取本拍最后选中的和弦。
  if(marks[i]&&l.hand!==0){run.extra++;return '多弹了一次'}
  const reason=s.action==='.'?'休止拍多弹了':!good?(l.hand!==1&&s.chord!==chord?'和弦应为 '+s.chord+'，弹了 '+chord:'应按 '+s.action+'，按了 '+action):!inTime?(delta<0?'抢拍':'拖拍'):'准'
  marks[i]={ok:good&&inTime,reason,delta,good}
  return reason+(good?' · '+(delta>0?'+':'')+delta+' ms':'')
}

// 按各组的和弦轮位置编排主、属、关系小调、下属及二级。
const degrees={G:[4,1,2,0,5],swing:[4,1,2,0,5],D:[1,5,6,4,2],A:[5,2,3,1,6],blue:[5,2,3,1,6],E:[2,6,7,5,3],F:[3,0,1,6,4],minorA:[5,2,3,1,6],minorC:[0,4,5,3,1]}
const arrangements=[
  ['远行','I V vi IV','6.67.767',2,4,62,'切分扫弦，第三拍留空。'],
  ['灯下','I vi IV V','03435343',2,4,56,'听低音移动，高音保持均匀。'],
  ['渡口','vi IV I V','034543',2,3,58,'三拍分解，第一拍突出低音。'],
  ['归途','I vi ii V I IV V I','0667',1,4,68,'每小节先拨低音，以轻上扫收尾。']
]
function generate(group){
  const names=(degrees[group.id]??[0,4,5,3,1]).map(i=>group.chords[i])
  const scale=Object.fromEntries(['I','V','vi','IV','ii'].map((k,i)=>[k,names[i]]))
  return arrangements.map(([title,form,pattern,sub,beats,bpm,tip])=>{
    if(group.id==='power'&&group.chords[0]==='C5'&&(pattern.includes('3')||pattern.includes('4'))){
      pattern=beats===3?'6.6967':'6.696.67'
      tip='第一拍重扫，第二拍下扫后立即止音，收尾轻上扫。'
    }
    if(group.id==='blue'&&title==='归途'){
      form='I I I I IV IV I I V IV I V'
      tip='十二小节蓝调，突出第二拍和第四拍，最后用属七和弦接回开头。'
    }
    const chords=form.split(' ').map(d=>scale[d])
    const steps=chords.flatMap(chord=>[...pattern].map(action=>({chord,action})))
    return {hand:2,title,tip,sub,beats,bpm,steps,chords}
  })
}
export function FontSize({size,scale}){
  return <div className="cf-font">
    <button aria-label="缩小和弦" disabled={size<=16} onClick={()=>scale(size-4)}>A−</button>
    <button aria-label="放大和弦" disabled={size>=52} onClick={()=>scale(size+4)}>A＋</button>
  </div>
}
const moves={'0':'低音','1':'五弦','2':'四弦','3':'三弦','4':'二弦','5':'一弦','6':'↓','7':'↑','9':'止','.':'空','L':'换'}
const method=[
 '每拍换一次和弦。先在心里唱出下一个和弦，再换手。',
 '小和弦之间匀速切换，先求连贯，再提速。',
 '让相邻两个和弦的共同音延续，听其余声部怎样移动。',
 '每拍一个和弦，听音高上行再回落。',
 '大三和弦与七和弦交替，听同一根音上的色彩变化。',
 '从 Dm7 经 G7 回到 Cmaj7，感受紧张与松弛。',
 '拇指带出低音，其余三音逐个弹清楚。',
 '从低到高再折返，保持每个音等长。',
 '每拍下扫，第一拍稍重，后三拍放松。',
 '正拍下扫，反拍上扫，手腕匀速摆动。',
 '第三拍只摆手，让前一拍的声音延续。',
 '下扫后立刻止音，听长短的反差。',
 '低音稳住，高音往返，突出一弦。',
 '每小节先拨低音，再轻扫两次。',
 '每拍换和弦，换好再下扫。',
 '每小节先拨低音，再接两下下扫、一下上扫。',
 '三拍一小节，每拍均匀拨两次。',
 '最后一个高音弹完再换和弦，下一拍低音落稳。',
 '第三拍落空，紧接的上扫保持轻巧。',
 '低音接轻扫。最后落在 Cmaj7，让余音自然消散。'
]
export function ChordLine({chords,choose,size,active=-1,flash}){
  return <div className="cf-chart" style={{'--sz':size+'px'}}>
    {chords.map((n,j)=><button key={j} data-hit={flash?.bar===j?String(flash.ok):undefined} aria-pressed={j===active} onClick={()=>choose(n,j)}>{n}</button>)}
  </div>
}
export default function CampPractice({api,listener,group,size,scale}){
  const course=group?generate(group):lessons
  const keys=group?Object.fromEntries(group.chords.map((chord,i)=>[chord,labels[i]])):grip
  const [guided,guide]=useState(false)
  const [selected,highlight]=useState(-1)
  const [id,pick]=useState(0),l=course[id]
  const [bpm,tempo]=useState(l.bpm),[phase,mode]=useState('idle')
  const [index,move]=useState(0),[feedback,tell]=useState(''),[result,report]=useState(null)
  const session=useRef(null),timer=useRef(0)
  const running=phase==='test'||phase==='demo'
  function stop(){
    clearInterval(timer.current)
    if(!group&&session.current?.demo)api.current?.reset()
    listener.current=null
    session.current=null
    mode('idle');move(0);report(null);tell('')
  }
  useEffect(()=>{
    const blur=()=>{if(session.current){stop();tell('练习已停止，请重新开始')}}
    window.addEventListener('blur',blur)
    return ()=>{window.removeEventListener('blur',blur);clearInterval(timer.current);if(!group&&session.current?.demo)api.current?.reset();session.current=null;listener.current=null}
  },[listener])
  function choose(i){if(i===id&&!guided){seek(0);return}stop();pick(i);tempo(course[i].bpm);highlight(-1)}
  useEffect(()=>{
    if(!group)api.current?.chooseFree(l.chords[0],false)
  },[id,api])
  useEffect(()=>{
    if(group){stop();highlight(-1)}
  },[group?.label,group?.chords])
  async function start(demo){
    stop()
    const run={demo,lesson:l,marks:[],extra:0}
    session.current=run
    mode(demo?'demo':'test')
    const ok=await api.current.prepare(group?l.steps[0].chord:l.hand===1?'Em':'C',!!group)
    if(session.current!==run)return
    if(!ok){stop();tell('请开启浏览器声音后重试');return}
    const beat=60000/bpm,period=beat/l.sub,lead=l.beats*l.sub
    const start=performance.now()+lead*period+70
    Object.assign(run,{start,period})
    move(-lead)
    if(!demo)listener.current=(action,chord)=>{
      const feedback=judge(run,action,chord,performance.now())
      if(feedback)tell(feedback)
    }
    let last=-lead-1
    timer.current=setInterval(()=>{
      const i=Math.floor((performance.now()-start)/period)
      if(i<=last)return
      last=i
      if(i>=l.steps.length){
        clearInterval(timer.current)
        listener.current=null;session.current=null
        mode('idle');move(0)
        if(demo){if(!group)api.current.reset();tell('示范结束，试试跟拍。');return}
        let count=0,hits=0
        const errors=[]
        l.steps.forEach((s,j)=>{
          const mark=run.marks[j]
          if(s.action!=='.'){count++;if(mark?.ok)hits++}
          if(!mark?.ok&&(mark||s.action!=='.'))errors.push([j,mark?.reason||'漏拍'])
        })
        const extra=run.extra+errors.filter(([i])=>l.steps[i].action==='.').length
        report({hits,count,extra,errors,marks:run.marks})
        tell('');return
      }
      move(i)
      if(i%l.sub===0)api.current.click(i%(l.sub*l.beats)===0)
      if(i>=0&&demo)api.current.play(l.steps[i],!!group)
    },10)
  }
  const i=Math.max(0,index),s=l.steps[i],span=l.beats*l.sub
  const from=Math.floor(i/span)*span
  const next=l.steps.slice(i+1).find(x=>x.chord!==s.chord)
  const slice=l.steps.slice(from,from+span)
  const pattern=l.steps.slice(0,l.steps.length/l.chords.length)
  const per=pattern.length
  const [tips,setTips]=useState(true)
  const [flash,paint]=useState(null)
  const cursor=useRef(0),fade=useRef(),settle=useRef()
  function seek(j){
    clearTimeout(settle.current)
    cursor.current=j*per
    highlight(j)
    paint(null)
  }
  useEffect(()=>{
    if(guided||!tips)return
    seek(0)
    function check(action,chord,strings,bass){
      const step=l.steps[cursor.current]
      const ok=match(l.hand,step,action,chord) ||
        (step.action==='0' && /^[0-5]$/.test(action) && strings?.length===1 && strings[0]===bass && (l.hand===1||step.chord===chord))
      const hit={ok,slot:cursor.current%per,bar:Math.floor(cursor.current/per)}
      paint(hit)
      api.current?.light(strings,ok)
      clearTimeout(fade.current)
      fade.current=setTimeout(()=>paint(null),440)
      if(ok){
        do {cursor.current=(cursor.current+1)%l.steps.length} while(l.steps[cursor.current].action==='.')
        highlight(Math.floor(cursor.current/per))
      }
    }
    function free(action,chord,strings,bass){
      if(l.hand===0){
        if(action==='L'){
          clearTimeout(settle.current)
          settle.current=setTimeout(()=>check(action,chord,[]),100)
        }
      }else if(action!=='L')check(action,chord,strings,bass)
    }
    free.freePlay=true
    listener.current=free
    return ()=>{
      clearTimeout(fade.current);clearTimeout(settle.current)
      if(listener.current===free)listener.current=null
    }
  },[guided,tips,id,group?.label,group?.chords,listener,api])
  const countIn=index<0
  const bar=j=>Math.floor(j/span)+1
  const beatName=j=>1+Math.floor((j%span)/l.sub)+(j%l.sub?' &':'')
  return <aside className={group?'cf-school':'cf-score cf-school'} aria-label={group?'和弦组练习':'篝火练习室'}>
    <header>{group?<strong style={{color:'#ffd495'}}>{group.label} · 伴奏</strong>:category.map((name,h)=><button key={name} aria-pressed={h===l.hand} onClick={()=>choose(course.findIndex(v=>v.hand===h))}>{name}</button>)}
      <select aria-label="选择练习" value={id} onChange={e=>choose(+e.target.value)}>
        {course.map((v,j)=>v.hand===l.hand&&<option key={j} value={j}>{String(j+1).padStart(2,'0')}　{v.title}</option>)}
      </select>
    </header>
    <div className="cf-charthead">
      <span>{guided?'节拍练习':'自由练习'}　·　{l.beats}/4　·　{per===1?'每拍换和弦':'每小节换和弦'}</span>
      {!guided&&<button className="cf-guide" aria-pressed={tips} onClick={()=>{setTips(!tips);paint(null);highlight(-1)}}>对错提示{tips?'开':'关'}</button>}
      {!group&&<FontSize size={size} scale={scale}/>}
    </div>
    <ChordLine flash={!guided&&tips?flash:null} chords={l.chords} size={size} active={running?Math.floor(i/per):selected}
      choose={(n,j)=>{if(!running){api.current?.chooseFree(n,!!group);seek(j)}}}/>
    {!guided&&<>
      {l.hand!==0&&<div className="cf-pattern">{pattern.map((step,j)=><span key={j} data-hit={tips&&flash?.slot===j?String(flash.ok):undefined} style={tips&&cursor.current%per===j?{borderBottom:'1px solid currentColor'}:undefined}><small>{beatName(j)}</small>{moves[step.action]}</span>)}</div>}
      <p>{group?l.tip:method[id]}</p>
    </>}
    <button className="cf-guide" aria-expanded={guided} onClick={()=>{stop();guide(!guided)}}>{guided?'返回自由练习':'示范与跟拍 ›'}</button>
    {guided&&<>
    <div className="cf-cue">
      <strong>{countIn?'预备 '+Math.ceil(-index/l.sub):hint(s,keys)}</strong>
      <span>{l.hand===2?'左手 '+keys[s.chord]+'　':''}{next?'接 '+next.chord+' '+keys[next.chord]:''}</span>
      <span>{bar(i)} / {bar(l.steps.length-1)} 小节</span>
    </div>
    <div className="cf-pulse">{slice.map((v,k)=>{
      const j=from+k,mark=session.current?.marks[j]||result?.marks[j]
      return <div key={j} className={j===index&&running?'now':mark?.ok?'hit':mark||((running&&phase==='test'&&index>j||result)&&v.action!=='.')?'miss':''}>
        <small>{beatName(j)}</small><b>{label(v)}</b><small>{v.action==='.'?'空':l.hand===0?v.chord:v.action}</small>
      </div>
    })}</div>
    <div className="cf-actions">
      <label><input type="range" aria-label="练习速度" disabled={running} min="36" max="120" value={bpm} onChange={e=>tempo(+e.target.value)}/>{bpm} BPM</label>
      {running?<button onClick={stop}>停止{phase==='demo'?'示范':'练习'}</button>:<>
        <button onClick={()=>start(true)}>听示范</button>
        <button className="cf-start" onClick={()=>start(false)}>{result?'再练一次':'开始跟拍'}</button>
      </>}
    </div>
    {result?<div role="status"><p>命中 {result.hits} / {result.count}　多弹 {result.extra} 次　{result.hits===result.count&&!result.extra?'全中，试着加快 4 BPM。':'先慢 6 BPM，把不稳的拍子练顺。'}</p>
      {result.errors.length>0&&<details><summary>查看 {result.errors.length} 处偏差</summary>{result.errors.map(([j,msg])=><p key={j}>第 {bar(j)} 小节 · {beatName(j)} 拍　{hint(l.steps[j],keys)}　{msg}</p>)}</details>}
      {id<course.length-1&&<button onClick={()=>choose(id+1)}>下一课 · {course[id+1].title} ›</button>}
    </div>:<p>{phase==='demo'?'示范中 · 跟着高亮读拍子':feedback||'先数一小节，亮拍再弹'}</p>}
    </>}
    <style>{`
      .cf-school header,.cf-cue,.cf-actions,.cf-actions label{display:flex;align-items:center;gap:6px}
      .cf-school header button,.cf-school .cf-actions button{min-height:30px;padding:5px 8px;border-radius:8px;white-space:nowrap;font-size:13px}
      .cf-school header button[aria-pressed=true]{background:#ffc7781a}
      .cf-school select{margin-left:auto;color:#f8dfbe;background:#172122;padding:6px;min-width:0;border:1px solid #ffe1ab42;border-radius:7px;font-size:13px}
      .cf-cue{justify-content:space-between;color:#dec9ad;font-size:12px;margin:9px 0}
      .cf-cue strong{font:22px Georgia,serif;color:#ffca83}
      .cf-pulse{display:flex;gap:3px}
      .cf-pulse>div{flex:1;text-align:center;background:#fff1;border-radius:6px;min-width:0;padding:3px 0}
      .cf-pulse b{display:block;font:17px Georgia,serif}
      .cf-pulse small{color:inherit;font:11px Georgia,serif}
      .cf-pulse .hit{color:#b1e6bf}.cf-pulse .miss{color:#ffa184}
      .cf-pulse .now,.cf-school .cf-actions button.cf-start{background:#ffca88;color:#312112}
      .cf-actions{margin-top:10px;flex-wrap:wrap}.cf-actions label{margin-right:auto;font-size:12px}
      .cf-actions input{width:min(9vw,108px);accent-color:#ffc585}
      .cf-school summary{cursor:pointer;color:#ffc686}
      @media(max-width:800px){.cf-school header button{padding:4px}.cf-cue strong{font-size:17px}.cf-pulse b{font-size:14px}}
    `}</style>
  </aside>
}
