import test from 'node:test'
import assert from 'node:assert/strict'
import {callModel,modelConfigured,publicModels,QWEN_FLASH,QWEN_PLUS,SEED_MINI} from '../lib/ai-hub.mjs'
import {probeQwenGrade} from '../app/api/ai-hub/qwen-probe.mjs'

test('isolated Beijing provider and bounded synthetic grading',async()=>{
 delete process.env.DASHSCOPE_38_API_KEY
 process.env.DASHSCOPE_BEIJING_WORKSPACE='ws-test'
 assert.equal(modelConfigured(QWEN_FLASH),false)
 process.env.DASHSCOPE_38_API_KEY='sk-ws-'+ 'a'.repeat(39)
 assert.equal(modelConfigured(QWEN_FLASH),true)
 const meta=publicModels()
 assert.equal(meta.find(v=>v.id===QWEN_FLASH).monthlyCallCap,30)
 assert.equal(meta.find(v=>v.id==='deepseek-flash').monthlyCallCap,100)
 assert.equal(meta.find(v=>v.id===SEED_MINI).gate,4)
 assert.doesNotMatch(JSON.stringify(meta),/DASHSCOPE|sk-ws-/)
 const calls=[],events=[]
 const db={rpc:async(n,p)=>{calls.push([n,p]);return {data:{ok:true}}},from:n=>({insert:v=>events.push(v)})}
 const http=async(u,o)=>{
   assert.equal(u,'https://ws-test.cn-beijing.maas.aliyuncs.com/compatible-mode/v1/chat/completions')
   assert.equal(o.redirect,'error')
   const d=JSON.parse(o.body)
   assert.equal(d.model,QWEN_FLASH);assert.equal(d.enable_thinking,false);assert.equal(d.max_tokens,1200)
   const {submission}=JSON.parse(d.messages[1].content)
   const score=submission.paragraphs[0].align==='center'?100:0
   return Response.json({choices:[{finish_reason:'stop',message:{content:JSON.stringify([{index:0,score,reason:'依据标题对齐方式',paragraphs:[1],uncertain:false}])}}],usage:{prompt_tokens:500,completion_tokens:50}})
 }
 for(const stage of ['reference','source'])assert.equal((await probeQwenGrade(db,stage,http)).passed,true)
 assert.equal(events.length,2)
 assert.ok(calls.every(([,p])=>p.p_model===QWEN_FLASH))
 await assert.rejects(callModel(QWEN_FLASH,[{role:'user',content:'x'.repeat(16001)}],{request:()=>assert.fail('unsafe request')}),/保护上限/)
 await assert.rejects(callModel(QWEN_FLASH,[],{request:async()=>Response.json({error:{code:'AllocationQuota.FreeTierOnly'}},{status:403})}),e=>e.providerCode==='AllocationQuota.FreeTierOnly')
 process.env.DASHSCOPE_BEIJING_WORKSPACE='evil.example.net'
 assert.equal(modelConfigured(QWEN_FLASH),false)
})

test('Plus uses only the dedicated key and separate gate',async()=>{
 process.env.DASHSCOPE_BEIJING_WORKSPACE='ws-test'
 process.env.DASHSCOPE_38_API_KEY='sk-ws-'+ 'a'.repeat(39)
 delete process.env.DASHSCOPE_PLUS_API_KEY
 assert.equal(modelConfigured(QWEN_PLUS),false)
 process.env.DASHSCOPE_PLUS_API_KEY='sk-ws-'+ 'b'.repeat(39)
 assert.equal(publicModels().find(v=>v.id===QWEN_PLUS).gate,6)
 const calls=[]
 const db={rpc:async(n,p)=>{calls.push(p);return {data:{ok:true}}},from:()=>({insert:()=>{}})}
 const send=async(u,o)=>{
  assert.ok(o.headers.Authorization.endsWith('b'.repeat(39)))
  const b=JSON.parse(o.body)
  assert.equal(b.model,QWEN_PLUS)
  assert.equal(b.enable_thinking,false)
  return Response.json({choices:[{finish_reason:'stop',message:{content:JSON.stringify([{index:0,score:0,reason:'未居中',paragraphs:[1],uncertain:false}])}}]})
 }
 assert.equal((await probeQwenGrade(db,'source',send,QWEN_PLUS)).passed,true)
 assert.ok(calls.every(c=>c.p_model===QWEN_PLUS))
})
