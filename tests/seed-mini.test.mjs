import test from 'node:test'
import assert from 'node:assert/strict'
import {SEED_MINI,MODELS,modelConfigured,publicModels,callModel,isPaidModel} from '../lib/ai-hub.mjs'
import {probeSeedGrade} from '../app/api/ai-hub/seed-probe.mjs'
import {retryGradeAi,gradeWithGate} from '../app/api/lulu-smart/ai-grade.mjs'
function dbMock(){
 const calls=[],events=[]
 return {calls,events,rpc:async(n,p)=>{calls.push({n,p});return {data:{ok:true}}},from:name=>{assert.equal(name,'cradle_ai_hub_events');return {insert:e=>events.push(e)}}}
}
const response=score=>Response.json({choices:[{finish_reason:'stop',message:{content:JSON.stringify([{index:0,score,paragraphs:[1],uncertain:false,reason:'检查段落对齐'}])}}],usage:{prompt_tokens:105,completion_tokens:21}})
test('Ark registration, public metadata and placeholder protection',async()=>{
 delete process.env.ARK_API_KEY
 assert.equal(modelConfigured(SEED_MINI),false)
 for(const value of ['<YOUR_API_KEY>','api-key-12345678901234',' ']){
  process.env.ARK_API_KEY=value
  await assert.rejects(callModel(SEED_MINI,[]),/未配置/)
 }
 process.env.ARK_API_KEY='test-value-only'
 assert.ok(isPaidModel(SEED_MINI))
 assert.ok(!isPaidModel('glm-4.7-flash'))
 assert.equal(MODELS['deepseek-flash'].monthlyCallCap,100)
 assert.equal(MODELS[SEED_MINI].gate,4)
 assert.doesNotMatch(JSON.stringify(publicModels()),/test-value-only|ARK_API_KEY/)
})
test('synthetic evidence and result parser: 60 fixtures, no provider network',async()=>{
 process.env.ARK_API_KEY='test-value-only'
 const db=dbMock()
 for(let i=0;i<60;i++){
  const result=await probeSeedGrade(db,i%2?'reference':'source',async(url,options)=>{
   assert.equal(url,'https://ark.cn-beijing.volces.com/api/v3/chat/completions')
   assert.equal(options.headers.Authorization,'Bearer test-value-only')
   const body=JSON.parse(options.body)
   assert.equal(body.model,SEED_MINI)
   assert.equal(body.thinking.type,'disabled')
   const data=JSON.parse(body.messages[1].content)
   return response(data.submission.paragraphs[0].align==='center'?100:0)
  })
  assert.ok(result.passed)
  assert.deepEqual(result.usage,{input:105,output:21})
 }
 assert.equal(db.events.length,60)
 assert.ok(db.calls.every(c=>c.p.p_model===SEED_MINI))
 assert.equal(db.calls.length,120)
})
test('429 releases the right gate with a provider cooldown and no model substitution',async()=>{
 process.env.ARK_API_KEY='test-value-only'
 const db=dbMock()
 await assert.rejects(probeSeedGrade(db,'source',async()=>Response.json({error:{code:'TooManyRequests'}},{status:429,headers:{'retry-after':'240'}})),/429/)
 assert.equal(db.calls[1].p.p_cooldown,240)
 assert.equal(db.calls[1].p.p_code,'rate_limit')
 assert.equal(db.calls[0].p.p_token,db.calls[1].p.p_token)
 assert.equal(db.events[0].status,'rate_limit')
})
test('reject truncated or unparseable model output, no extra paid request',async()=>{
 process.env.ARK_API_KEY='test-value-only'
 await assert.rejects(probeSeedGrade(dbMock(),'source',async()=>Response.json({choices:[{finish_reason:'length'}]})),/未完整/)
 await assert.rejects(probeSeedGrade(dbMock(),'source',async()=>Response.json({choices:[{finish_reason:'stop',message:{content:'[]'}}]})),/格式异常/)
 let n=0
 await assert.rejects(retryGradeAi({gradingModel:SEED_MINI},{},{grade:async()=>{n++;throw Error('AI评分返回格式异常')}}))
 assert.equal(n,1)
})
test('do not send a submission when the gate is busy',async()=>{
 let n=0
 await assert.rejects(gradeWithGate({rpc:async()=>({data:{ok:false,code:'busy'}})},{gradingModel:SEED_MINI},{},{grade:async()=>n++}),/正在AI评分/)
 assert.equal(n,0)
})
