'use client'
import {useState} from 'react'
import {attempts,rubric,applyGrade} from './manual-grades.mjs'
import './office-bank.css'

const modes={same:'统一总分',individual:'逐人总分',items:'按细则评分'}
const filled=v=>v!==undefined && String(v).trim()!==''
const summary=r=>r.pending?(r.pending===100?'待评':r.score+' 分，待评 '+r.pending+' 分'):r.score+' 分'
function Mark({label,value,onChange,max=100,hint='留空不改'}) {
  return <input type="text" inputMode="decimal" autoComplete="off" aria-label={label}
    value={value??''} onChange={e=>onChange(e.target.value)} placeholder={hint} maxLength={7}
    aria-invalid={filled(value)&&(!/^\d+(\.\d)?$/.test(value.trim())||Number(value)>max)}/>
}
function numeric(value) {
  if (!/^\d+(\.\d)?$/.test(String(value).trim())) throw Error('请输入非负分数，最多一位小数')
  return Number(value)
}
export default function BatchReview({rows,title,busy,save,labels}) {
  const [open,setOpen]=useState(false)
  const [message,report]=useState('')
  if(!rows?.length)return null
  return <div className="ofbank lr-batch-root">
    {!open&&<button type="button" disabled={busy} onClick={()=>{report('');setOpen(true)}}>批量手动评分</button>}
    {message&&<span role="status">{message}</span>}
    {open&&<Editor {...{rows,title,busy,labels}} close={()=>setOpen(false)} submit={async edits=>{
      const info=await save(edits)
      report(info||('已保存 '+edits.length+' 人的教师评分。'))
      setOpen(false)
    }}/>}
  </div>
}
function Editor({rows,title,busy,labels,close,submit}) {
  const [students]=useState(()=>[...attempts(rows).values()].map(ws=>ws[0]))
  const [mode,setMode]=useState('same'),[same,setSame]=useState('')
  const [selected,pick]=useState(()=>new Set(students.map(w=>w.id)))
  const [totals,setTotals]=useState({}),[marks,setMarks]=useState({})
  const [active,expand]=useState(''),[error,fail]=useState(''),[saving,lock]=useState(false)
  const [filter,search]=useState('')
  const visible=students.filter(w=>w.student_name?.includes(filter.trim())||!filter.trim())
  const template=rubric(students[0].result)
  const fields=(id,list)=>list.map((d,i)=>{
    const name=d.label||labels?.[d.key]||String(d.key)
    return <label className="lr-batch-field" key={d.key}>
      <span>{i+1}. {name}<small>{id==='all'?'':d.pending?'待评 · ':'原得分 '+d.matched+' · '}满分 {d.total}</small></span>
      <Mark label={name+' 得分'} max={d.total} value={marks[id]?.[d.key]}
        hint={id==='all'?'留空不改':marks.all?.[d.key]||'留空不改'}
        onChange={v=>setMarks(prev=>({...prev,[id]:{...prev[id],[d.key]:v}}))}/>
    </label>
  })
  const changes=[], preview=new Map()
  let warning='',existing=0,waiting=0
  for(const w of students){
    if(!selected.has(w.id))continue
    const id=w.id,r=w.result
    const edit={id,version:r.reviewVersion||null,score:r.score,pending:r.pending||0}
    try {
      if(mode==='items'){
        edit.mode='items'
        const list=rubric(r)
        edit.marks={}
        if(Object.values(marks.all||{}).some(filled)&&
           (template.length!==list.length||list.some((d,i)=>d.key!==template[i].key||d.total!==template[i].total||d.label!==template[i].label)))
          throw Error('细则不同，请在该学生名下分别填写')
        for(const d of list){
          const value=filled(marks[id]?.[d.key])?marks[id][d.key]:marks.all?.[d.key]
          if(filled(value))edit.marks[d.key]=numeric(value)
        }
        if(!Object.keys(edit.marks).length)continue
      }else{
        const value=mode==='same'?same:totals[id]
        if(!filled(value))continue
        edit.mode='total'
        edit.total=numeric(value)
      }
      const next=applyGrade(r,edit,'preview','')
      preview.set(id,summary(next))
      if(!r.pending||r.pending<100)existing++
      if(next.pending)waiting++
      changes.push(edit)
    }catch(e){warning ||= w.student_name+' · '+e.message;preview.set(id,'请检查')}
  }
  async function confirmSave(){
    if(saving||busy||warning||!changes.length)return
    const prompt=['《'+title+'》',modes[mode]+(mode==='same'?' '+numeric(same)+' 分':''),
      '确定保存 '+changes.length+' 人的成绩吗？其中 '+existing+' 人已有全部或部分成绩。',
      mode==='items'?'按分项重新合计，取代原总评。':'保留原分项记录，以教师总分为准。',
      waiting?'保存后仍有 '+waiting+' 人待评。':''].filter(Boolean).join('\n')
    if(!window.confirm(prompt))return
    lock(true);fail('')
    try{await submit(changes)}catch(e){fail(e.message||'未收到保存结果，请刷新核对');lock(false)}
  }
  function cancel(){
    const dirty=filled(same)||Object.values(totals).some(filled)||Object.values(marks).some(m=>Object.values(m).some(filled))
    if(!dirty||window.confirm('放弃本次未保存的分数？'))close()
  }
  return <fieldset disabled={busy||saving} className="lr-batch">
    <legend>批量手动评分</legend>
    <div className="lr-batch-bar"><strong>{title}</strong><button type="button" onClick={cancel}>取消</button></div>
    <div>{Object.entries(modes).map(([k,name])=><button key={k} type="button" aria-pressed={mode===k}
      disabled={k==='items'&&!template.length} onClick={()=>{setMode(k);fail('');expand('')}}>{name}</button>)}</div>
    <p>每人只修改当前计分答卷，历史提交保留。分数最多一位小数，留空不改。只保存当前模式。</p>
    {mode==='same'&&<label className="lr-batch-field">统一给分（满分 100）<Mark label="统一给分" hint="输入总分" value={same} onChange={setSame}/></label>}
    {mode==='items'?<>
      <p>可给选中学生统一填分，也可展开姓名旁的细则单独填分。个人值优先，按分项合计替换原总评。</p>
      <details key="common"><summary>统一填写细则 · 共 {template.length} 项</summary>{fields('all',template)}</details>
    </>:<small>总分独立保存，原分项仅供参考，当前答卷不再自动补评。</small>}
    <div className="lr-batch-bar"><div>
      <button type="button" onClick={()=>pick(new Set(students.map(w=>w.id)))}>全选已交</button>
      <button type="button" onClick={()=>pick(new Set(students.filter(w=>w.result.pending).map(w=>w.id)))}>只选待评</button>
      <button type="button" onClick={()=>pick(new Set())}>清空选择</button></div>
      <input type="search" aria-label="搜索学生" placeholder="搜索姓名" value={filter} onChange={e=>search(e.target.value)}/>
    </div>
    <div className="lr-batch-list">
      {visible.map(w=>{
        const id=w.id,checked=selected.has(id),list=rubric(w.result)
        return <div className="lr-batch-entry" key={id}>
          <div className="lr-batch-line">
            <label><input type="checkbox" checked={checked} onChange={()=>pick(prev=>{
              const next=new Set(prev);if(checked)next.delete(id);else next.add(id);return next
            })}/>{w.student_name}<small>{summary(w.result)}</small></label>
            {mode==='individual'&&<Mark value={totals[id]} label={w.student_name+' 总分'} onChange={v=>{
              setTotals({...totals,[id]:v});if(!checked&&filled(v))pick(new Set([...selected,id]))
            }}/>}
            {mode==='items'&&<button type="button" disabled={!checked||!list.length} aria-expanded={active===id} onClick={()=>expand(active===id?'':id)}>{active===id?'收起':'填细则'}</button>}
            <b>{preview.get(id)||'不改'}</b>
          </div>
          {mode==='items'&&checked&&active===id&&fields(id,list)}
        </div>
      })}
      {!visible.length&&<p>未找到学生。</p>}
    </div>
    <div className="lr-batch-bar"><span aria-live="polite">已选 {selected.size} / {students.length} 人 · 将保存 {changes.length} 人
      {filter.trim()&&<small>搜索只筛选显示，隐藏的选中项仍参与保存。</small>}</span>
      <button type="button" className="primary" disabled={!!warning||!changes.length||busy||saving} onClick={confirmSave}>{saving?'保存中…':'保存评分'}</button></div>
    {(warning||error)&&<p className="of-ai-error" role="alert">{warning||error}</p>}
  </fieldset>
}
