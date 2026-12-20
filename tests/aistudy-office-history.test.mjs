import {test} from 'node:test'
import assert from 'node:assert/strict'
import {classList, summarize, visibleGroups, excelData} from '../app/aistudy/admin/office-history.mjs'

const row = (id,sid,score,pending=0,teacherPriorityAt=null) => ({
  id, registered_student_id:sid, student_name:'同名', sno:'00'+sid,
  created_at:'2026-12-0'+id+'T01:00:00Z', result:{score,pending,teacherPriorityAt}
})
const task = {task:'t',title:'Word',published:'2026-12-01T00:00:00Z',attempts:[
  row(1,1,90),row(2,1,91),row(3,1,60.6,0,'2026-12-05'),row(4,2,0),row(5,3,45,55),row(6,2,98,2)
]}
test('uses Lulu priority, includes zero and excludes pending scores from averages',()=>{
  const a=summarize(task)
  assert.equal(a.groups.length,3)
  assert.equal(a.graded,2)
  assert.equal(a.passed,1)
  assert.equal(a.average,30.3)
  assert.equal(a.high,60.6)
  assert.equal(visibleGroups(a.groups,'001').length,1)
  const sheets=excelData([a],'国贸')
  assert.equal(sheets.学生成绩.length,4)
  assert.equal(sheets.提交记录.length,7)
  assert.equal(sheets.学生成绩[1][4],'001')
  assert.equal(sheets.学生成绩[3][5],'待评')
})
test('does not combine unlinked names or fabricate averages',()=>{
  const a=summarize({attempts:[row(1,null,0,100),row(2,null,0,100)]},false)
  assert.equal(a.groups.length,2)
  assert.equal(a.average,null)
})
test('only classes with work, sorted by most recent submission',()=>{
  const list=classList([{cls:'B',submissions:1,latest:'2026-01-01'},{cls:'none',submissions:0},{cls:'',submissions:18},{cls:'A',submissions:2,latest:'2026-12-01'}])
  assert.deepEqual(list.map(c=>c.cls),['A','B'])
})
