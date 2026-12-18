'use client'
import {useState,useRef,useEffect} from 'react'

export function eligible(w) {
  return !w.result?.teacherTotal && w.result?.details?.some(d=>d.pending&&d.smartPending&&!d.teacherMarked)
}
export function orderedGroups(rows){
  const people=new Map()
  for(const w of rows.filter(eligible)){
    const key=w.registered_student_id||w.student_name||w.id
    if(!people.has(key))people.set(key,[])
    people.get(key).push(w.id)
  }
  return [...people.values()]
}
export async function runGrades(rows,model,send,stop,progress){
  let done=0,waiting=0,saved=0,skipped=0,calls=0
  const groups=orderedGroups(rows)
  for(let group of groups){
    while(group.length){
      if(stop.current)return {done,saved,waiting,skipped,calls,stopped:true}
      if(model.left!=null&&calls>=model.left)throw Error('本月保护次数已用完，请选择其他模型继续。')
      const ids=group.slice(0,8)
      const result=await send(ids)
      if(result.model!==model.id||!result.processed?.includes(ids[0])||result.processed.some(id=>!ids.includes(id)))
        throw Error('返回结果与所选模型或答卷不一致，请刷新核对。')
      group=group.filter(id=>!result.processed.includes(id))
      done+=result.processed.length
      saved+=result.saved
      skipped+=result.skipped
      waiting+=result.waiting
      if(!result.skipped)calls++
      progress({done,saved,waiting,skipped,calls})
    }
  }
  return {done,saved,waiting,skipped,calls}
}
const label=m=>m.name+(m.left===0?' · 本月已达上限':m.left!=null?' · 本月剩 '+m.left+' 次':m.paid?' · 按量付费':' · 免费')
export default function GradePicker({task,rows,choices=[],original,busy,api,lock,refresh,children}) {
  const [picked,choose]=useState(''),[note,report]=useState(''),[running,setRunning]=useState(false)
  const [err,fail]=useState(''),[stopping,setStopping]=useState(false)
  const cancel=useRef(false),active=useRef(false),mounted=useRef(true)
  useEffect(()=>{mounted.current=true;return ()=>{cancel.current=true;mounted.current=false}},[])
  const pending=rows.filter(eligible)
  const current=choices.find(m=>m.id===(picked||original))
  const blocked=!current||current.left===0||busy||running||!!task.bank_deleted_at
  function pick(e){choose(e.target.value);fail('');report('')}
  const selector=location=><label>评分模型
    <select aria-label={location+'评分模型'} disabled={busy||running} value={current?.id||''} onChange={pick}>
      {!current&&<option value="">请选择模型</option>}
      {choices.map(m=><option key={m.id} value={m.id} disabled={m.left===0}>{label(m)}{m.id===original?'（作业默认）':''}</option>)}
    </select></label>
  async function start(targets) {
    if(active.current||blocked||!targets.length)return
    const model=current
    const prompt=['《'+task.title+'》','使用 '+model.name+' 补评 '+targets.length+' 份答卷？',
      '沿用本作业的评分细则，只补未评项，保留教师评分。不会修改其他班或题库默认模型。',
      model.id!==original?'本次使用你选择的模型，结果可能与原模型不同。':'',
      model.pilot?'千问为试跑模型，受本月次数和免费额度限制，达到上限即停。':'',
      model.paid?'本次会使用模型额度，超出免费额度可能按量计费。':'',
      '请保持页面打开，已保存的成绩可在中断后保留。'].filter(Boolean).join('\n')
    if(!window.confirm(prompt))return
    cancel.current=false;active.current=true;setRunning(true);lock(true);setStopping(false);fail('')
    const status=({done,saved,waiting,skipped})=>model.name+' · 已处理 '+done+' / '+targets.length+' 份，写入 '+saved+' 份'+(skipped?'，跳过已评 '+skipped+' 份':'')+(waiting?'，仍需复核 '+waiting+' 份':'')
    report(status({done:0,saved:0}))
    try{
      const res=await runGrades(targets,model,ids=>api('bankGradeSelected',{id:task.id,ids,model:model.id,confirmPaid:model.paid}),cancel,p=>report(status(p)))
      report(status(res)+(res.stopped?'。已停止。':'。'))
    }catch(e){fail(e.message||'评分中断，请刷新核对已保存的成绩。')}
    finally{
      try{if(mounted.current)await refresh()}catch{fail(prev=>prev+' 成绩列表刷新失败，请重新打开答卷。')}
      active.current=false;setRunning(false);lock(false)
    }
  }
  async function queueOriginal(){
    if(blocked||current.id!==original||current.pilot)return
    if(!window.confirm('使用作业默认模型 '+current.name+' 在后台补评？'+(current.paid?'可能产生调用费用。':'')+'可关闭页面，稍后刷新成绩查看。'))return
    lock(true);report('');fail('')
    try{
      const response=await api('bankAiEnqueue',{id:task.id})
      report(response.queued?'已提交后台队列，请稍后刷新成绩核对进度。':'没有可自动补评的答卷，请刷新成绩。')
    }catch(e){fail(e.message)}finally{lock(false)}
  }
  const single=w=><div className="of-regrade-row">{selector('单份')}<button type="button" disabled={blocked} onClick={()=>start([w])}>重新AI评分</button></div>
  return <>
   {original&&<div className="of-regrade">
    <div className="of-regrade-row">
      {selector('批量')}
      <button type="button" className="primary" disabled={blocked||!pending.length} onClick={()=>start(pending)}>批量AI补评（{pending.length}份）</button>
      {!running&&current&&current.id===original&&!current.pilot&&current.left!==0&&pending.length>0&&
        <button type="button" disabled={blocked} onClick={queueOriginal}>默认模型后台补评</button>}
      {running?<button type="button" disabled={stopping} onClick={()=>{cancel.current=true;setStopping(true)}}>{stopping?'本次返回后停止':'停止补评'}</button>:
       <button type="button" disabled={busy} onClick={async()=>{lock(true);try{await refresh();fail('');report('成绩已刷新。')}catch(e){fail(e.message)}finally{lock(false)}}}>刷新成绩</button>}
    </div>
    {!running&&current?.left===0&&<div role="alert" className="of-ai-error">{current.name} 已达到每月 {current.cap} 次的保护上限，请在上方更换模型。</div>}
    {!running&&!current&&<p>本作业默认模型不可用，请选择已配置的模型。</p>}
    {!running&&current?.cooldown&&Date.parse(current.cooldown)>Date.now()&&<p>当前模型冷却中，可更换模型或在 {new Date(current.cooldown).toLocaleTimeString()} 后重试。</p>}
    {!running&&current?.pilot&&<small>剩余次数是小信的调用上限，实际免费额度以百炼为准。达到限制时停止，不切换到其他模型。</small>}
    {note&&<div className="of-ai-progress" role="status">{note}{running?' 请保持页面打开。':''}</div>}
    {err&&<div role="alert" className="of-ai-error">{err}</div>}
   </div>}
   {children(single)}
  </>
}
