import {loadWork} from '../lulu-smart/large-files.mjs'
import {part} from '../xiaoxin-studio/grade.mjs'
import {createHash,randomUUID} from 'node:crypto'
import {SEED_MINI,MODELS,modelConfigured} from '../../../lib/ai-hub.mjs'
import {aiFailureCode,calibrated,documentEvidence,gradeEvidence,gradeWithGate,mergeAiRetry,teacherApproval} from '../lulu-smart/ai-grade.mjs'

// One short-lived, single-use service ticket authorizes exactly one operation,
// bank version and ordered set of (work ID, document checksum) pairs.
const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/
export function recoveryScope(x){
 if(!x||!['source','reference','recover'].includes(x.stage)||typeof x.bank!=='string'||!uuid.test(x.bank)||
    !Number.isSafeInteger(x.revision)||x.revision<0||typeof x.sig!=='string'||!/^[a-f0-9]{64}$/.test(x.sig))return null
 if(!Array.isArray(x.items)||x.items.length>8||(x.stage==='recover')!==(x.items.length>0))return null
 if(!x.items.every(i=>typeof i==='string'&&uuid.test(i.slice(0,36))&&/^\.[a-f0-9]{32}$/.test(i.slice(36))))return null
 if(new Set(x.items.map(i=>i.slice(0,36))).size!==x.items.length)return null
 return ['seed-recovery-v1',x.stage,x.bank,x.revision,x.sig,x.items.join(','),''].join(':')
}
const eligible=d=>d.pending&&d.smartPending&&!d.teacherMarked
export function passed(rows,total){
 const ref=rows?.find(r=>r.stage==='reference'),src=rows?.find(r=>r.stage==='source')
 return total>0&&[ref,src].every(r=>r&&r.auto_total===total&&r.pending===100-total)&&ref.score>=total*.9&&src.score<=total*.75&&ref.score-src.score>=total*.15
}
export function evidence(doc,answer,person=''){
 const ev=documentEvidence(doc,{resume:answer.criteria.some(c=>/简历|求职|教育背景/.test(c.label))})
 // A successful parse and the protection flag are direct evidence for document usability.
 const settings=part(Buffer.from(doc.file,'base64'),'word/settings.xml')
 const protect=settings.match(/<w:documentProtection\b[^>]*>/)?.[0]
 ev.wordFile={format:'docx',documentXMLParsed:true,hasEditableText:ev.paragraphs.some(p=>p.runs.length>0),
  editingRestricted:!!protect&&/w:enforcement="(?:1|true|on)"/.test(protect)&&!/w:edit="none"/.test(protect)}
 // Never send names from the roster, file data, work IDs or registration data.
 const name=person.trim()
 const scrub=s=>name.length>1?s.replaceAll(name,'[姓名]'):s
 for(const p of ev.paragraphs){
  p.text=scrub(p.text)
  for(const run of p.runs)run.text=scrub(run.text)
 }
 ev.tables=ev.tables.map(t=>t.map(row=>row.map(scrub)))
 return ev
}
// Repeat the machine-readable bounds in the system prompt. All returned
// scores, evidence IDs and indexes still go through the strict Lulu parser.
export function boundedOutput(request,doc,criteria){
 const caps=criteria.flatMap((c,i)=>c.mode==='manual'?[]:[[i,c.pts]])
 const allowed=doc.paragraphs.map(p=>p.id)
 return async(url,opts)=>{
  const body=JSON.parse(opts.body)
  const format='wordFile 是答卷实际解析结果，含正文是否解析成功、是否有可编辑文本及是否限制编辑。涉及 Word 文件的可编辑性时，需结合这些字段及实际内容判断。输出前逐项核对。仅输出 JSON 数组，恰好 '+caps.length+' 项。每项必须有 index、score、reason、paragraphs、uncertain 五个字段。按此 [index,最高分] 列表各输出一次，不得漏项或越界：'+JSON.stringify(caps)+'。score 为 0 至该项最高分之间的数值。reason 必须是非空中文短句。paragraphs 只允许答卷中的下列整数，禁止引用参考文档的段落号或编造编号：'+JSON.stringify(allowed)+'。纯页面或文档结构可用空数组。缺乏依据时 uncertain 用布尔值 true。不得为了通过格式检查改变评分规则。'
  body.messages[0].content+='\n'+format
  return request(url,{...opts,body:JSON.stringify(body)})
 }
}
function checkedGrade(a,doc,ref,timeoutMs){
 return gradeEvidence(a,doc,ref,{timeoutMs,request:boundedOutput(fetch,doc,a.criteria)})
}
export async function recoverSeed(db,x){
 if(!recoveryScope(x)||!modelConfigured(SEED_MINI))return {status:'unavailable'}
 const {data:b,error}=await db.from('lulu_office_bank').select('answer').eq('id',x.bank).eq('bank_revision',x.revision).is('bank_deleted_at',null).maybeSingle()
 if(error||!b||b.answer.aiCalibration?.signature!==x.sig||!calibrated(b.answer))return {status:'bank_changed'}
 const answer={...b.answer,gradingModel:SEED_MINI}
 const sig=teacherApproval(answer,'recovery').signature
 const total=answer.criteria.filter(c=>c.mode!=='manual').reduce((sum,c)=>sum+c.pts,0)
 const reference=evidence(answer.masterDoc,answer)
 const base={bank_id:x.bank,bank_revision:x.revision,model:SEED_MINI,old_signature:x.sig,new_signature:sig}
 if(x.stage!=='recover'){
  const stage=x.stage
  const cleared=await db.from('cradle_ai_hub_validations').delete().match({bank_id:x.bank,bank_revision:x.revision,model:SEED_MINI,stage})
  if(cleared.error)return {status:'validation_unavailable'}
  const doc=stage==='reference'?reference:evidence(answer.sourceDoc,answer)
  const r=await gradeWithGate(db,answer,doc,{purpose:'upgrade_validation',grade:(a,d)=>checkedGrade(a,d,reference,44000)})
  const v={...base,stage,score:r.score,pending:r.pending,auto_total:total,checked_at:new Date().toISOString()}
  const saved=await db.from('cradle_ai_hub_validations').upsert(v)
  if(saved.error)return {status:'validation_save_failed'}
  return {status:'validated',stage,score:r.score,pending:r.pending,total,usage:r.usage,items:r.details.map(d=>[d.matched,d.pending])}
 }
 const checks=await db.from('cradle_ai_hub_validations').select('stage,score,pending,auto_total').match(base).gt('checked_at',new Date(Date.now()-86400000).toISOString())
 if(checks.error||!passed(checks.data,total))return {status:'validation_required'}
 const targets=new Map(x.items.map(s=>s.split('.')))
 const works=await db.from('xx_studio_work').select('id,task,document,result,student_name').in('id',[...targets.keys()])
 if(works.error||works.data?.length!==targets.size)return {status:'work_changed'}
 const tasks=await db.from('xx_studio_items').select('id,answer').eq('office_bank_id',x.bank).eq('kind','作业').is('bank_deleted_at',null).in('id',[...new Set(works.data.map(w=>w.task))])
 if(tasks.error||!tasks.data?.length||tasks.data.some(t=>t.answer.aiCalibration?.signature!==x.sig||!calibrated(t.answer)))return {status:'task_changed'}
 const jobs=works.data.filter(w=>w.result?.details?.some(eligible))
 if(jobs.some(w=>!tasks.data.some(t=>t.id===w.task)||createHash('md5').update(w.document).digest('hex')!==targets.get(w.id)))return {status:'work_changed'}
 if(!jobs.length)return {status:'nothing_pending'}
 // One shared provider lease per bounded batch. Count and log each request separately.
 const token=randomUUID(),args={p_token:token,p_model:SEED_MINI}
 const claim=await db.rpc('lulu_ai_claim_model',args)
 if(claim.error||!claim.data?.ok)return {status:claim.data?.code||'busy',until:claim.data?.until}
 let cooldown=0,code='ok',provider=null
 try{
  // Reuse only identical redacted inputs within this authorized batch.
  const groups=new Map(),rows=[]
  for(const w of jobs){
   const index=x.items.findIndex(pair=>pair.startsWith(w.id))
   try{
    const doc=evidence({file:await loadWork(db,w.document)},answer,w.student_name||'')
    if(!doc.paragraphs.length&&!doc.images.length){rows.push({index,status:'no_evidence'});continue}
    const key=createHash('sha256').update(w.document).update(JSON.stringify(doc)).digest('hex')
    if(!groups.has(key))groups.set(key,{doc,entries:[]})
    groups.get(key).entries.push({index,w})
   }catch{rows.push({index,status:'parse_error'})}
  }
  if(groups.size>1){
   const gate=()=>db.from('lulu_ai_gate')
   const match={id:MODELS[SEED_MINI].gate,lease_token:token}
   const cur=await gate().select('month_calls').match(match).single()
   if(!cur.data||cur.error)return {status:'lease_error'}
   const inc=await gate().update({month_calls:cur.data.month_calls+groups.size-1}).match(match).select('id').single()
   if(inc.error||!inc.data)return {status:'counter_error'}
  }
  await Promise.all([...groups.values()].map(async({doc,entries})=>{
   const start=Date.now()
   let status='other',usage,providerCode=null
   try{
    const fresh=await checkedGrade(answer,doc,reference,43000)
    usage=fresh.usage
    const done=await Promise.all(entries.map(async({w,index})=>{
     try{
      const next=mergeAiRetry(w.result,fresh)
      if(next.pending>=w.result.pending)return {index,status:'needs_review'}
      delete next.aiError;delete next.aiRetryAt;delete next.aiRetryAttempts;delete next.providerCode
      next.reviewVersion=randomUUID()
      const save=await db.rpc('lulu_save_grade_result',{p_work:w.id,p_task:w.task,p_previous:w.result,p_next:next,p_signature:x.sig})
      const status=save.error?'write_error':!save.data?'changed':next.pending?'partial':'ok'
      return {index,status,pending:next.pending}
     }catch{return {index,status:'write_error'}}
    }))
    rows.push(...done)
    status=done.find(v=>v.status!=='ok')?.status||'ok'
   }catch(e){
    status=aiFailureCode(e);providerCode=e.providerCode||null
    const delay=status==='auth'?3600:status==='rate_limit'?Math.max(180,e.retryAfter||0):['timeout','provider'].includes(status)?120:0
    if(delay>=cooldown){cooldown=delay;code=status;provider=providerCode}
    for(const {index} of entries)rows.push({index,status})
   }finally{
    await db.from('cradle_ai_hub_events').insert({model:SEED_MINI,module:'lulu',purpose:'seed_recovery',status,provider_code:providerCode,input_tokens:usage?.input??null,output_tokens:usage?.output??null,duration_ms:Date.now()-start})
   }
  }))
  return {status:'processed',calls:groups.size,rows}
 }finally{
  await db.rpc('lulu_ai_release_model',{...args,p_code:code,p_provider_code:provider,p_cooldown:Math.min(3600,cooldown)})
 }
}
