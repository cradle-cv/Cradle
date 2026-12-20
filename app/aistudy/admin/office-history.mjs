import {attempts} from '../../lulu/manual-grades.mjs'

export function scored(work) {
  return !work.result?.pending && Number.isFinite(work.result?.score)
}

export function summarize(task, linked=true) {
  // Unregistered submissions cannot safely be merged on a name.
  const groups = linked ? [...attempts(task.attempts).values()] : task.attempts.map(w => [w])
  const marks = groups.map(g => g[0]).filter(scored).map(w => w.result.score)
  const average = marks.length ? Math.round(marks.reduce((a,b) => a+b,0) * 10 / marks.length) / 10 : null
  return {...task, groups, graded:marks.length, average,
    passed:marks.filter(n => n >= 60).length, high:marks.length ? Math.max(...marks) : null}
}

export function visibleGroups(groups, query) {
  const q = query.trim().toLowerCase()
  return q ? groups.filter(g => g.some(w => [w.student_name,w.sno].some(s => String(s || '').toLowerCase().includes(q)))) : groups
}

export function classList(data) {
  return data.filter(c => c.cls && c.submissions > 0)
    .sort((a,b) => Date.parse(b.latest) - Date.parse(a.latest) || a.cls.localeCompare(b.cls,'zh-CN'))
}

export const stamp = value => new Date(value).toLocaleString('zh-CN',{timeZone:'Asia/Shanghai',hour12:false})
export const mark = w => scored(w) ? w.result.score : '待评'
export function excelData(history, cls) {
  const summary = [['班级','作业','发布时间','提交人数','提交次数','已评分人数','待评人数','平均分','最高分','及格人数']]
  const grades = [['班级','作业','发布时间','姓名','学号','成绩','提交次数','采用的提交时间']]
  const records = [['班级','作业','发布时间','姓名','学号','成绩','提交时间','采用记录']]
  for (const t of history) {
    const base = [cls,t.title,stamp(t.published)]
    summary.push([...base,t.groups.length,t.attempts.length,t.graded,t.groups.length-t.graded,t.average,t.high,t.passed])
    for (const group of t.groups) {
      const w = group[0]
      grades.push([...base,w.student_name,String(w.sno || ''),mark(w),group.length,stamp(w.created_at)])
      group.forEach((row,i) => records.push([...base,row.student_name,String(row.sno || ''),mark(row),stamp(row.created_at),i === 0 ? '是' : '']))
    }
  }
  return {作业汇总:summary,学生成绩:grades,提交记录:records}
}
