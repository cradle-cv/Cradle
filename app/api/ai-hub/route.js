import {requireAdmin} from '@/lib/serverAuth'
import {amdTestState,runAmdTest} from './amd-test.mjs'
import {probeQwenGrade} from './qwen-probe.mjs'
import {isQwenPilot,SEED_MINI,isPaidModel,publicModels,validModel,modelConfigured,callModel} from '@/lib/ai-hub.mjs'
import {gradeWithGate,aiFailureCode,teacherApproval,calibrated} from '../lulu-smart/ai-grade.mjs'
import {recoverWork} from '../lulu-smart/recover-work.mjs'
export const runtime='nodejs'
export const maxDuration=60
const reply=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}})
export async function GET(req){
 const auth=await requireAdmin(req);if(auth.error)return auth.error
 const db=auth.db
 const [s,g,e,t,b]=await Promise.all([db.from('cradle_ai_hub_settings').select('default_model,auto_enabled,paid_auto_enabled,seed_chat_limit,seed_chat_day,seed_chat_calls,last_worker_at,last_worker_status,updated_at').eq('id',1).single(),db.from('lulu_ai_gate').select('id,last_code,provider_code,lease_until,cooldown_until,usage_month,month_calls'),db.from('cradle_ai_hub_events').select('id,created_at,module,model,purpose,status,provider_code,input_tokens,output_tokens,duration_ms').order('created_at',{ascending:false}).limit(40),db.rpc('cradle_ai_hub_tasks'),db.from('lulu_office_bank').select('id,title,bank_revision,gradingProfile:answer->>gradingProfile,gradingModel:answer->>gradingModel').is('bank_deleted_at',null).not('answer->>gradingProfile','is',null).order('created_at',{ascending:false})])
 if(s.error||g.error||e.error||t.error||b.error)return reply({error:'读取AI Hub失败'},503)
 return reply({amdTest:amdTestState(),settings:s.data,models:publicModels().map(m=>({...m,state:g.data.find(v=>v.id===m.gate)||null})),events:e.data,tasks:t.data,banks:b.data,modules:[{id:'lulu',name:'彔彔 Office 智能评分',connected:true},{id:'xiaoxin',name:'小信教学助手',connected:s.data.seed_chat_limit>0&&modelConfigured(SEED_MINI)},{id:'cyberclass',name:'Cyberclass',connected:false},{id:'residency',name:'驻地心象',connected:false},{id:'pei',name:'配配识别',connected:false},{id:'trip',name:'旅行翻译',connected:false},{id:'rike',name:'艺术阅览室',connected:false},{id:'closet',name:'衣橱',connected:false}]})
}
export async function POST(req){
 const auth=await requireAdmin(req);if(auth.error)return auth.error
 const db=auth.db
 try{const d=await req.json()
 if(d.action==='settings'){
  if(!validModel(d.default_model)||!modelConfigured(d.default_model)||typeof d.auto_enabled!=='boolean'||typeof d.paid_auto_enabled!=='boolean')return reply({error:'设置无效或模型未配置'},400)
  if((isPaidModel(d.default_model)||d.paid_auto_enabled||d.seed_chat_limit>0)&&d.confirmPaid!==true)return reply({error:'请确认按量计费'},400)
  if(d.seed_chat_limit!==undefined&&(!Number.isInteger(d.seed_chat_limit)||d.seed_chat_limit<0||d.seed_chat_limit>100000||(d.seed_chat_limit>0&&!modelConfigured(SEED_MINI))))return reply({error:'请配置豆包并检查每日答疑上限'},400)
  const u=await db.from('cradle_ai_hub_settings').update({...(d.seed_chat_limit===undefined?{}:{seed_chat_limit:d.seed_chat_limit}),default_model:d.default_model,auto_enabled:d.auto_enabled,paid_auto_enabled:d.paid_auto_enabled,updated_at:new Date().toISOString()}).eq('id',1);if(u.error)throw Error('保存设置失败')
  return reply({ok:true})
 }
 if(d.action==='amd_test'){
  const {status,...result}=await runAmdTest()
  return reply(result,status)
 }
 if(d.action==='probe'){
  if(!validModel(d.model)||!modelConfigured(d.model))return reply({error:'模型未配置'},400)
  if(isPaidModel(d.model)&&d.confirmPaid!==true)return reply({error:'请确认按量计费'},400)
  if(isQwenPilot(d.model)){
   const started=Date.now(),reference=await probeQwenGrade(db,'reference',fetch,d.model),source=await probeQwenGrade(db,'source',fetch,d.model)
   if(!reference.passed||!source.passed)return reply({error:'千问模拟对照未通过',reference,source},422)
   return reply({ok:true,model:d.model,reference,source,durationMs:Date.now()-started})
  }
  const result=await gradeWithGate(db,{gradingModel:d.model},null,{purpose:'health',grade:async()=>{const r=await callModel(d.model,[{role:'system',content:'只回复 OK，不要输出其他内容。'},{role:'user',content:'OK'}],{maxTokens:32,timeoutMs:12000});if(!r.content?.trim())throw Error('模型返回空内容');return {model:d.model,usage:r.usage}}})
  return reply({ok:true,model:result.model,usage:result.usage})
 }
 if(d.action==='validate_model'||d.action==='apply_model'){
  if(typeof d.bank!=='string'||!/^[a-f0-9-]{36}$/i.test(d.bank)||!Number.isInteger(d.revision)||!validModel(d.model)||!modelConfigured(d.model))return reply({error:'题目或候选模型无效'},400)
  if(isPaidModel(d.model)&&d.confirmPaid!==true)return reply({error:'请确认按量计费'},400)
  const {data:b,error:be}=await db.from('lulu_office_bank').select('answer,bank_revision').eq('id',d.bank).eq('bank_revision',d.revision).is('bank_deleted_at',null).maybeSingle()
  if(be||!b||!calibrated(b.answer))return reply({error:'原题配置已变更或尚未校准，请在Lulu处理'},409)
  if((b.answer.gradingModel||'glm-4.7-flash')===d.model)return reply({error:'请选择不同的候选模型'},400)
  if(d.action==='apply_model'){
   if(d.confirmed!==true||typeof d.includePublished!=='boolean')return reply({error:'请确认升级范围'},400)
   const {data,error}=await db.rpc('cradle_ai_hub_apply_model',{p_bank:d.bank,p_revision:d.revision,p_model:d.model,p_include_published:d.includePublished,p_admin:auth.user.username||auth.user.id})
   if(error)throw Error(error.message)
   return reply(data)
  }
  if(!['reference','source'].includes(d.stage))return reply({error:'无效试评阶段'},400)
  const clear=await db.from('cradle_ai_hub_validations').delete().eq('bank_id',d.bank).eq('bank_revision',d.revision).eq('model',d.model).eq('stage',d.stage);if(clear.error)throw Error('清理旧验证失败')
  const answer={...b.answer,gradingModel:d.model},signature=teacherApproval(answer,'hub-validation').signature
  const result=await gradeWithGate(db,answer,d.stage==='reference'?answer.masterDoc:answer.sourceDoc,{purpose:'upgrade_validation'})
  const autoTotal=answer.criteria.filter(c=>c.mode!=='manual').reduce((n,c)=>n+c.pts,0)
  const saved=await db.from('cradle_ai_hub_validations').upsert({bank_id:d.bank,bank_revision:d.revision,model:d.model,old_signature:b.answer.aiCalibration.signature,new_signature:signature,stage:d.stage,score:result.score,pending:result.pending,auto_total:autoTotal,checked_at:new Date().toISOString()})
  if(saved.error)throw Error('保存模型验证结果失败')
  return reply({score:result.score,pending:result.pending,autoTotal,model:d.model,stage:d.stage})
 }
 if(d.action==='retry'){
  if(typeof d.task!=='string'||!/^[a-f0-9-]{36}$/i.test(d.task))return reply({error:'无效作业'},400)
  const {data:t}=await db.from('xx_studio_items').select('gradingModel:answer->>gradingModel').eq('id',d.task).maybeSingle()
  if(isPaidModel(t?.gradingModel)&&d.confirmPaid!==true)return reply({error:'请确认按量计费'},400)
  const {data,error}=await db.rpc('cradle_ai_hub_next',{p_task:d.task,p_auto:false});if(error)throw Error('读取待评任务失败');if(!data?.length)return reply({empty:true})
  return reply(await recoverWork(db,data[0].work_id))
 }
 return reply({error:'未知操作'},400)
 }catch(e){return reply({error:e.message||'操作失败',code:aiFailureCode(e),providerCode:e.providerCode||null,retryAt:e.retryAt||null},503)}
}
