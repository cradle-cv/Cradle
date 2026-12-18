export function attempts(rows) {
  const groups = new Map()
  for (const w of rows) {
    const key = w.registered_student_id ? 'id:'+w.registered_student_id : 'legacy:'+(w.student_name?.trim()||w.id)
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key).push(w)
  }
  for (const group of groups.values()) group.sort((a,b)=>
    String(b.result.teacherPriorityAt||'').localeCompare(String(a.result.teacherPriorityAt||'')) ||
    Number(!!a.result.pending)-Number(!!b.result.pending) || b.result.score-a.result.score ||
    String(b.created_at).localeCompare(String(a.created_at)) || String(b.id).localeCompare(String(a.id)))
  return groups
}
export function rubric(r) {
  const rows = (r.beforeTotal||r).details||[]
  if (rows.length && rows.every(d=>d.unit==='分') && Math.abs(rows.reduce((s,d)=>s+d.total,0)-100)<0.001) return rows
  // Older Word tasks assign equal weight to each field, with matches counted in units.
  if (!rows.length || !rows.every(d=>!d.unit && Number.isFinite(d.ratio))) return []
  return rows.map((d,i)=>{
    const total=(Math.round(1000*(i+1)/rows.length)-Math.round(1000*i/rows.length))/10
    return {...d,total,unit:'分',matched:Math.round(d.ratio*total*10)/10,legacyCounts:[d.matched,d.total]}
  })
}
export function validMark(n,max=100) {
  return Number.isFinite(n) && n>=0 && n<=max && Math.abs(n*10-Math.round(n*10))<1e-7
}
export function applyGrade(r,edit,version,at) {
  let next={...r,reviewVersion:version,teacherPriorityAt:at}
  if (edit.note!==undefined) {
    if (typeof edit.note!=='string'||edit.note.length>600) throw Error('评语请控制在600字内')
    next.teacherNote=edit.note.trim()
  }
  if (edit.mode==='total') {
    if (!validMark(edit.total)) throw Error('总分须为 0 至 100 分，最多一位小数')
    // Keep the historical evidence out of the active queue for unfinished AI items.
    next.beforeTotal=r.beforeTotal||{score:r.originalScore??r.score,pending:r.pending||0,details:r.details||[]}
    next.originalScore=next.beforeTotal.score
    Object.assign(next,{teacherTotal:true,details:[],score:edit.total,pending:0})
  } else {
    const rows=rubric(r), marks=edit.marks
    if (edit.mode!=='items'||!rows.length||!marks||typeof marks!=='object'||Array.isArray(marks)||
        Object.keys(marks).some(k=>!rows.some(d=>String(d.key)===k))) throw Error('评分项不匹配，请刷新答卷')
    if (!Object.keys(marks).length) {
      if (edit.note===undefined || r.teacherTotal) throw Error('请填写分项得分')
      return next
    }
    delete next.teacherTotal
    delete next.beforeTotal
    delete next.originalScore
    next.details=rows.map(d=>{
      if (!Object.hasOwn(marks,d.key)) return d
      const n=marks[d.key]
      if (!validMark(n,d.total)) throw Error('分项得分超出范围或超过一位小数')
      return {...d,matched:n,pending:false,teacherMarked:true,
        originalMatched:Object.hasOwn(d,'originalMatched')?d.originalMatched:d.pending?null:d.matched}
    })
    next.score=Math.round(next.details.reduce((s,d)=>s+(d.pending?0:d.matched),0)*10)/10
    next.pending=Math.round(next.details.reduce((s,d)=>s+(d.pending?d.total:0),0)*10)/10
    if (r.teacherTotal && next.pending) throw Error('从总评切换到分项评分时，请填完所有待评项')
  }
  if (!next.pending) for (const key of ['aiError','aiRetryAt','aiRetryAttempts','providerCode']) delete next[key]
  return next
}
export function prepareBatch(rows,edits,now,uuid) {
  const current=new Map([...attempts(rows).values()].map(([w])=>[w.id,w.result]))
  if (!Array.isArray(edits)||!edits.length||edits.length>current.size) throw Error('请重新选择本次作业的答卷')
  return edits.map(edit=>{
    const r=current.get(edit?.id)
    if (!r || (r.reviewVersion||null)!==edit.version || r.score!==edit.score || (r.pending||0)!==edit.pending)
      throw Error('计分答卷或成绩已变化，请刷新后重新评分')
    current.delete(edit.id)
    const next=applyGrade(r,{mode:edit.mode,marks:edit.marks,total:edit.total},uuid(),now)
    return {id:edit.id,previous:r,next}
  })
}
