import test from 'node:test'
import assert from 'node:assert/strict'
import {attempts,applyGrade,prepareBatch,rubric} from '../app/lulu/manual-grades.mjs'

const base={score:27,pending:60,teacherNote:'保留评语',aiError:'queued',details:[
 {key:'0',label:'版式',unit:'分',matched:27,total:40,pending:false},
 {key:'1',label:'内容',unit:'分',matched:0,total:60,pending:true,smartPending:true}
]}
const grade=(r,e)=>applyGrade(r,e,'new-version','2026-12-18T03:00:00Z')
const rows=['a','b','c'].map(id=>({id,student_name:'同名',registered_student_id:id,result:base}))
const edit={id:'a',score:27,pending:60,version:null,mode:'total',total:88.5}
const batch=edits=>prepareBatch(rows,edits,'now',()=>crypto.randomUUID())
test('direct total retains the evidence and teacher note, with no auto-gradable rows',()=>{
 const next=grade(base,edit)
 assert.equal(next.score,88.5)
 assert.equal(next.teacherNote,base.teacherNote)
 assert.deepEqual(next.beforeTotal.details,base.details)
 assert.equal(next.pending,0)
 assert.equal(next.aiError,undefined)
 assert.deepEqual(next.details,[])
 assert.equal(grade(next,{...edit,total:0}).beforeTotal.score,27)
 assert.equal(base.pending,60)
})
test('original rubric can replace the teacher total when all missing scores are supplied',()=>{
 const next=grade(base,edit)
 assert.throws(()=>grade(next,{mode:'items',marks:{0:3}}))
 const graded=grade(next,{mode:'items',marks:{1:59.5}})
 assert.equal(graded.teacherTotal,undefined)
 assert.equal(graded.score,86.5)
 assert.equal(graded.pending,0)
 assert.equal(graded.details[1].teacherMarked,true)
 assert.equal(graded.details[1].originalMatched,null)
})
test('partial grading keeps other AI items open, accepts zero and tracks original marks',()=>{
 const r=grade(base,{mode:'items',marks:{0:0}})
 assert.equal(r.score,0)
 assert.equal(r.pending,60)
 assert.equal(r.details[0].originalMatched,27)
 assert.equal(r.details[1].smartPending,true)
 assert.equal(grade(r,{mode:'items',marks:{0:40}}).details[0].originalMatched,27)
})
test('bounds, types, precision and keys',()=>{
 for(const total of [null,undefined,'',false,'90',-1,100.1,1.23,NaN,Infinity])assert.throws(()=>grade(base,{...edit,total}))
 for(const marks of [{0:40.1},{1:-1},{2:1},{0:null},{0:'3'},{0:3.14},{}])assert.throws(()=>grade(base,{mode:'items',marks}))
})
test('wrong task, stale, duplicated, empty or changed submissions are rejected',()=>{
 for(const edits of [[],[edit,edit],[{...edit,id:'not-here'}],[{...edit,score:28}],[{...edit,pending:0}],[{...edit,version:'old'}]])assert.throws(()=>batch(edits))
 const changes=batch([edit,{...edit,id:'b',total:0}])
 assert.deepEqual(changes.map(x=>x.next.score),[88.5,0])
 assert.notEqual(changes[0].next.reviewVersion,changes[1].next.reviewVersion)
})
test('a lower teacher grade stays current with repeated attempts and registered namesakes',()=>{
 const older={...rows[0],id:'older',result:{score:99,pending:0}}
 const groups=attempts([older,{...rows[0],result:grade(base,edit)},rows[1]])
 assert.equal(groups.size,2)
 assert.equal(groups.get('id:a')[0].id,'a')
})
test('older equal-weight checklists support item grading',()=>{
 const r={score:50,details:['font','pics','text'].map(key=>({key,total:2,matched:1,ratio:.5}))}
 assert.deepEqual(rubric(r).map(x=>x.total),[33.3,33.4,33.3])
 assert.equal(grade(r,{mode:'items',marks:{font:33.3,pics:33.4,text:33.3}}).score,100)
})
