import {requireAdmin} from '@/lib/serverAuth'
import {publicModels,validModel,modelConfigured,callModel} from '@/lib/ai-hub.mjs'
import {gradeWithGate,aiFailureCode} from '../lulu-smart/ai-grade.mjs'
import {recoverWork} from '../lulu-smart/recover-work.mjs'
export const runtime='nodejs'
export const maxDuration=60
const reply=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}})
export async function GET(req){
 const auth=await requireAdmin(req);if(auth.error)return auth.error
 const db=auth.db
 const [s,g,e,t]=await Promise.all([db.from('cradle_ai_hub_settings').select('default_model,auto_enabled,paid_auto_enabled,last_worker_at,last_worker_status,updated_at').eq('id',1).single(),db.from('lulu_ai_gate').select('id,last_code,provider_code,lease_until,cooldown_until,usage_month,month_calls'),db.from('cradle_ai_hub_events').select('id,created_at,module,model,purpose,status,provider_code,input_tokens,output_tokens,duration_ms').order('created_at',{ascending:false}).limit(40),db.rpc('cradle_ai_hub_tasks')])
 if(s.error||g.error||e.error||t.error)return reply({error:'读取AI Hub失败'},503)
 return reply({settings:s.data,models:publicModels().map(m=>({...m,state:g.data.find(v=>v.id===m.gate)||null})),events:e.data,tasks:t.data,modules:[{id:'lulu',name:'彔彔 Office 智能评分',connected:true},{id:'xiaoxin',name:'小信教学助手',connected:false},{id:'cyberclass',name:'Cyberclass',connected:false},{id:'residency',name:'驻地心象',connected:false},{id:'pei',name:'配配识别',connected:false},{id:'trip',name:'旅行翻译',connected:false},{id:'rike',name:'艺术阅览室',connected:false},{id:'closet',name:'衣橱',connected:false}]})
}
export async function POST(req){
 const auth=await requireAdmin(req);if(auth.error)return auth.error
 const db=auth.db
 try{const d=await req.json()
 if(d.action==='settings'){
  if(!validModel(d.default_model)||!modelConfigured(d.default_model)||typeof d.auto_enabled!=='boolean'||typeof d.paid_auto_enabled!=='boolean')return reply({error:'设置无效或模型未配置'},400)
  if((d.default_model==='deepseek-flash'||d.paid_auto_enabled)&&d.confirmPaid!==true)return reply({error:'请确认按量计费'},400)
  const u=await db.from('cradle_ai_hub_settings').update({default_model:d.default_model,auto_enabled:d.auto_enabled,paid_auto_enabled:d.paid_auto_enabled,updated_at:new Date().toISOString()}).eq('id',1);if(u.error)throw Error('保存设置失败')
  return reply({ok:true})
 }
 if(d.action==='probe'){
  if(!validModel(d.model)||!modelConfigured(d.model))return reply({error:'模型未配置'},400)
  if(d.model==='deepseek-flash'&&d.confirmPaid!==true)return reply({error:'请确认按量计费'},400)
  const result=await gradeWithGate(db,{gradingModel:d.model},null,{purpose:'health',grade:async()=>{const r=await callModel(d.model,[{role:'system',content:'只回复 OK，不要输出其他内容。'},{role:'user',content:'OK'}],{maxTokens:32,timeoutMs:12000});if(!r.content?.trim())throw Error('模型返回空内容');return {model:d.model,usage:r.usage}}})
  return reply({ok:true,model:result.model,usage:result.usage})
 }
 if(d.action==='retry'){
  if(typeof d.task!=='string'||!/^[a-f0-9-]{36}$/i.test(d.task))return reply({error:'无效作业'},400)
  const {data:t}=await db.from('xx_studio_items').select('gradingModel:answer->>gradingModel').eq('id',d.task).maybeSingle()
  if(t?.gradingModel==='deepseek-flash'&&d.confirmPaid!==true)return reply({error:'请确认按量计费'},400)
  const {data,error}=await db.rpc('cradle_ai_hub_next',{p_task:d.task,p_auto:false});if(error)throw Error('读取待评任务失败');if(!data?.length)return reply({empty:true})
  return reply(await recoverWork(db,data[0].work_id))
 }
 return reply({error:'未知操作'},400)
 }catch(e){return reply({error:e.message||'操作失败',code:aiFailureCode(e),providerCode:e.providerCode||null,retryAt:e.retryAt||null},503)}
}
