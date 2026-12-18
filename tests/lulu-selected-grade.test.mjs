import {test} from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {modelChoices,scoreSelected} from '../app/api/lulu-smart/selected-grade.mjs'
import {teacherApproval,pendingAi} from '../app/api/lulu-smart/ai-grade.mjs'
import {QWEN_FLASH,QWEN_PLUS,SEED_MINI} from '../lib/ai-hub.mjs'
process.env.ARK_API_KEY='mock-only'
process.env.DASHSCOPE_BEIJING_WORKSPACE='ws-mock'
process.env.DASHSCOPE_38_API_KEY=process.env.DASHSCOPE_PLUS_API_KEY='sk-ws-'+ 'mock'.repeat(10)
process.env.DEEPSEEK_API_KEY='mock-only'
// Minimal stored Word XML fixture for the bounded XML reader.
function fixture(){
 const name=Buffer.from('word/document.xml'),xml=Buffer.from('<w:document><w:body><w:p><w:r><w:t>测试姓名内容</w:t></w:r></w:p></w:body></w:document>')
 const local=Buffer.alloc(30),central=Buffer.alloc(46),end=Buffer.alloc(22)
 local.writeUInt32LE(0x04034b50);local.writeUInt16LE(name.length,26)
 central.writeUInt32LE(0x02014b50);central.writeUInt32LE(xml.length,20);central.writeUInt32LE(xml.length,24);central.writeUInt16LE(name.length,28)
 end.writeUInt32LE(0x06054b50);end.writeUInt16LE(1,10);end.writeUInt32LE(30+name.length+xml.length,16)
 return Buffer.concat([local,name,xml,central,name,end]).toString('base64')
}
const file=fixture()
function setup(model=SEED_MINI){
 const answer={sourceDoc:{file},masterDoc:{file},gradingModel:'deepseek-flash',gradingProfile:'visual',
 criteria:[{category:'版式',label:'标题',mode:'smart',pts:60},{category:'格式',label:'正文',mode:'smart',pts:40}]}
 answer.aiCalibration=teacherApproval(answer,'test')
 const rows=[1,2].map(()=>({id:randomUUID(),student_name:'测试姓名',document:file,result:pendingAi(answer.criteria,'test')}))
 Object.assign(rows[0].result.details[1],{teacherMarked:true,pending:false,matched:22})
 rows[0].result.pending=60
 const data={id:randomUUID(),model,ids:rows.map(w=>w.id),confirmPaid:true}
 const state={calls:0,saves:[],owner:'teacher'}
 const db={
  from(table){
   const filter={}
   return {select(){return this},eq(k,v){filter[k]=v;return this},is(){return this},in(){return this},insert(){return {}},
    maybeSingle(){return {data:filter.owner_name===state.owner&&filter.id===data.id?{answer,signature:answer.aiCalibration.signature}:null}},
    then(cb){cb({data:table==='xx_studio_work'&&filter.task===data.id?rows:[]})}}
  },
  async rpc(fn,args){
   if(fn==='lulu_batch_review'){state.saves.push(...args.p_changes);return {data:args.p_changes.length}}
   assert.equal(args.p_model,model)
   return {data:state.block?{ok:false,code:'budget'}:{ok:true}}
  }
 }
 async function provider(url,opts){
   state.calls++
   const msg=JSON.parse(opts.body)
   assert.equal(msg.model,model);assert.ok(!opts.body.includes('测试姓名'))
   const items=[[0,50,'标题较清楚',[1],false],[1,35,'格式合理',[1],false]]
   const value=model===SEED_MINI?items.map(([index,score,reason,paragraphs,uncertain])=>({index,score,reason,paragraphs,uncertain})):items
   return Response.json({choices:[{finish_reason:'stop',message:{content:JSON.stringify(value)}}]})
 }
 return {db,answer,rows,data,state,invoke:()=>scoreSelected(db,'teacher',data,provider)}
}
for(const model of [SEED_MINI,QWEN_FLASH,QWEN_PLUS])test('explicit grading with '+model,async()=>{
 const {invoke,state,answer}=setup(model)
 const res=await invoke()
 assert.equal(res.model,model);assert.equal(res.saved,2);assert.equal(state.calls,1)
 assert.deepEqual(state.saves.map(v=>v.next.score),[72,85])
 assert.equal(answer.gradingModel,'deepseek-flash')
 assert.equal(state.saves[0].next.details[1].teacherMarked,true)
})
test('denies unknown model, missing consent, wrong owner, other task, budget or duplicate IDs',async()=>{
 for(const change of [x=>x.data.model='invalid',x=>x.data.confirmPaid=false,x=>x.state.owner='other',x=>x.rows[1].id=randomUUID(),x=>x.state.block=true,x=>x.data.ids[1]=x.data.ids[0]]){
   const x=setup();change(x);await assert.rejects(x.invoke);assert.equal(x.state.calls,0);assert.equal(x.state.saves.length,0)
 }
})
test('manual totals cannot be replaced',async()=>{
 const x=setup();x.rows[0].result.teacherTotal=true
 assert.equal((await x.invoke()).skipped,1);assert.equal(x.state.calls,0)
})
test('monthly quota display and reset',async()=>{
 const gates=[{id:3,usage_month:new Date().toISOString().slice(0,7)+'-01',month_calls:100},{id:5,usage_month:'2025-01-01',month_calls:30}]
 const choices=await modelChoices({from:()=>({select:()=>({data:gates})})})
 assert.equal(choices.find(m=>m.id==='deepseek-flash').left,0)
 assert.equal(choices.find(m=>m.id===QWEN_FLASH).left,30)
})
