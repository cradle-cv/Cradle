import {useState} from 'react'
import {rubric} from './manual-grades.mjs'
import './office-bank.css'

function parts(d,labels={}){let s=d.label||labels[d.key]||d.key||'评分项',i=s.indexOf(' · ');return i<0?['操作要求',s]:[s.slice(0,i),s.slice(i+3)]}
function grouped(rows){let groups=new Map();for(const [group,row] of rows){if(!groups.has(group))groups.set(group,[]);groups.get(group).push(row)}return [...groups]}

export function RubricList({criteria}){return <details className="lr-sheet" open><summary>评分标准 <small>{criteria.length} 项</small></summary>{grouped(criteria.map(c=>[c.category||'操作要求',c])).map(([g,items])=><section key={g}><h4>{g}</h4>{items.map((c,i)=><div className="lr-line" key={i}><span>{c.label}</span><small>{c.mode==='manual'?'教师评分':'自动核验'}</small><b>{c.pts} 分</b></div>)}</section>)}</details>}

export function scoreSummary(r){let auto=(r.details||[]).filter(d=>d.pending&&d.smartPending).reduce((n,d)=>n+d.total,0);if(!r.pending)return r.score+' / 100';return ['已评 '+r.score+' / '+(100-r.pending)+' 分',auto?'智能评分未完成 '+auto+' 分':'',r.pending>auto?'教师复核 '+(r.pending-auto)+' 分':''].filter(Boolean).map((v,i)=>i===0&&r.pending===100?'答卷已保存':v).join(' · ')}
export default function ScoreFeedback({result,labels}){let rows=result.details||[];return <div className="lr-sheet"><h3>逐项评分</h3>{result.teacherTotal&&<p>教师总评 {result.score} 分，原分项不参与本次总分。</p>}{result.teacherNote&&<p className="lr-note"><b>教师评语：</b>{result.teacherNote}</p>}{result.beforeTotal&&<details><summary>原评分记录 · {scoreSummary(result.beforeTotal)}</summary><ScoreFeedback result={result.beforeTotal} labels={labels}/></details>}{grouped(rows.map(d=>[parts(d,labels)[0],d])).map(([g,items])=><section key={g}><h4>{g}</h4>{items.map(d=>{let state=d.pending?'wait':d.matched<d.total?'loss':'ok',name=parts(d,labels)[1],checks=d.checks||[];return <details className="lr-item" key={d.key} open={state==='loss'||undefined}><summary><span>{name}</span><small data-state={state}>{d.pending?(d.smartPending?'智能评分未完成':'待教师评分'):d.teacherMarked?'教师已评':state==='ok'?'已达标':'需修改'}</small><b>{d.pending?'待评':d.matched} / {d.total} {d.unit||'项'}</b></summary>{d.teacherMarked&&<p>教师给分：{d.matched} 分{d.originalMatched!=null?'；原核验得分：'+d.originalMatched+' 分':''}。</p>}{checks.map((c,i)=><div className="lr-check" key={i}><strong>{c.where||'核验记录'}</strong><div>要求：{c.expected}</div><div>实际：{c.actual}</div></div>)}{!checks.length&&<p>{d.pending?(d.smartPending?'本项尚无可靠核验结果，未计为零分。':'此项等待教师查看答卷后给分。'):d.first?'请检查第 '+d.first+' 项。':'本项没有额外的核验记录。'}</p>}</details>})}</section>)}</div>}

export function ManualScore({work,busy,onSave,labels}){
 const r=work.result,rows=rubric(r)
 const [mode,change]=useState(r.teacherTotal||!rows.length?'total':'items')
 const points=mode==='items'
 return <details className="lr-sheet lr-manual"><summary>教师手动评分</summary>
  <form key={r.reviewVersion||'initial'} onSubmit={e=>{
    e.preventDefault()
    const f=new FormData(e.currentTarget)
    const marks=Object.fromEntries(rows.filter(d=>points&&f.get('m'+d.key)!=null&&f.get('m'+d.key)!==''&&
      (r.teacherTotal||d.pending||Number(f.get('m'+d.key))!==d.matched)).map(d=>[d.key,Number(f.get('m'+d.key))]))
    onSave({id:work.id,mode,version:r.reviewVersion||null,marks,total:points?null:Number(f.get('total')),note:String(f.get('note')||'')})
  }}>
   {rows.length>0&&<div><button type="button" aria-pressed={!points} onClick={()=>change('total')}>直接给总分</button>
    <button type="button" aria-pressed={points} onClick={()=>change('items')}>按细则评分</button></div>}
   {points?<><p>{r.teacherTotal?'保存后将用分项合计替代教师总评，请填完待评项。':'按项给分，可修改自动得分。待评项留空可稍后继续。'}</p>
   {rows.map(d=><label className="lr-mark" key={d.key}><span>{d.label||labels[d.key]||d.key}<small>{d.pending?'待评':'当前 '+d.matched+' 分'} · 满分 {d.total}</small></span>
   <input aria-label={(d.label||d.key)+' 得分'} name={'m'+d.key} type="number" required={!!r.teacherTotal} step="0.1" min="0" max={d.total} placeholder="待评" defaultValue={d.pending?'':d.matched}/></label>)}</>:
   <label>教师总评（满分 100）<input required name="total" type="number" min="0" max="100" step="0.1" defaultValue={r.pending?'':r.score}/></label>}
   <label>教师评语（选填）<textarea name="note" rows={2} maxLength={600} defaultValue={r.teacherNote||''}/></label>
   <button className="primary" disabled={busy}>保存教师评分</button>
  </form></details>
}
