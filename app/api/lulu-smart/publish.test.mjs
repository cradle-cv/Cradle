import test from 'node:test'
import assert from 'node:assert/strict'
import {publishAnswer,matchesLegacyTask} from './publish.mjs'
import {calibrated,gradeThesis} from './ai-grade.mjs'
import {isThesis} from './thesis.mjs'
const criteria=[{label:'论文目录',pts:40,mode:'smart'},{label:'页眉页码',pts:50,mode:'smart'},{label:'答辩',pts:10,mode:'manual'}]
const issues=[{index:0},{index:1}]
const bank={body:'论文编排',bank_revision:2,answer:{criteria,unverified:issues,sourceDoc:{file:'src'},masterDoc:{file:'ref'}}}
const data={revision:2,reviewMode:'ai',confirmSmart:true,profile:'standard',model:'doubao-seed-2-0-mini-260428',confirmPaid:true}
const publish=patch=>publishAnswer(bank,'teacher',{...data,...patch},issues)
test('standard AI preserves teacher choices, fails closed on stale or ambiguous requests',async t=>{
 const old=process.env.ARK_API_KEY
 process.env.ARK_API_KEY='test-only'
 t.after(()=>{if(old===undefined)delete process.env.ARK_API_KEY;else process.env.ARK_API_KEY=old})
 const a=publish({})
 assert(isThesis(a)&&calibrated(a))
 assert.deepEqual(a.criteria.map(c=>c.mode),['smart','smart','manual'])
 assert(!a.unverified)
 assert.throws(()=>publish({revision:1}))
 assert.throws(()=>publish({confirmPaid:false}))
 assert.throws(()=>publishAnswer(bank,'teacher',{revision:2,confirmReview:true},issues))
 const hand=publish({reviewMode:'manual',confirmReview:true})
 assert(hand.criteria.every(c=>c.mode==='manual'))
 const prior={body:bank.body,answer:{...hand,unverified:issues}}
 assert(matchesLegacyTask(bank,prior,issues))
 assert(!matchesLegacyTask(bank,{...prior,body:'changed'},issues))
 assert(!matchesLegacyTask(bank,{...prior,answer:hand},issues))
 const mock=rows=>gradeThesis(a,{}, {},{request:async()=>Response.json({choices:[{finish_reason:'stop',message:{content:JSON.stringify(rows)}}]})})
 const row=[0,25,'部分完成',false]
 const result=await mock([row,[1,50,'正确',false]])
 assert.equal(result.score,75)
 assert.equal(result.pending,10)
 await assert.rejects(mock([row,row]))
 await assert.rejects(mock([row,[1,51,'超分',false]]))
 await assert.rejects(mock([row]))
})
