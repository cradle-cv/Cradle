import {loadWork} from '../lulu-smart/large-files.mjs'
import {validProfile,calibrated,gradeWithGate,aiFailureCode,mergeAiRetry} from './ai-grade.mjs'
export async function recoverWork(db,id,{owner=null,automatic=false}={}){
 const {data:w,error:we}=await db.from('xx_studio_work').select('id,task,result,document').eq('id',id).maybeSingle()
 if(we||!w)throw Error('答卷不存在')
 let q=db.from('xx_studio_items').select('answer').eq('id',w.task).eq('kind','作业').is('bank_deleted_at',null)
 if(owner!==null)q=q.eq('owner_name',owner)
 const {data:t,error:te}=await q.maybeSingle()
 if(te||!t||!validProfile(t.answer.gradingProfile)||!calibrated(t.answer))throw Error('作业未启用有效AI评分或无权访问')
 if(!w.result?.details?.some(d=>d.pending&&d.smartPending&&!d.teacherMarked))return {skipped:true,pending:w.result?.pending||0}
 const old=w.result
 async function save(next){next.reviewVersion=crypto.randomUUID();const u=await db.rpc('lulu_save_grade_result',{p_work:w.id,p_task:w.task,p_previous:old,p_next:next,p_signature:t.answer.aiCalibration.signature});if(u.error)throw Error('评分结果写入失败：'+u.error.message);if(!u.data)throw Error('成绩或评分配置已经变化，请刷新后重试')}
 let fresh
 try{fresh=await gradeWithGate(db,t.answer,{file:await loadWork(db,w.document)},{purpose:automatic?'queue':'recovery'})}
 catch(e){const code=aiFailureCode(e);if(automatic){const attempts=Number(old.aiRetryAttempts||0)+(['busy','cooldown'].includes(code)?0:1);const delay=['busy','cooldown'].includes(code)?120:Math.min(3600,120*2**Math.min(attempts,5));await save({...old,aiError:code,providerCode:e.providerCode||null,aiRetryAttempts:attempts,aiRetryAt:new Date(Date.now()+delay*1000).toISOString()})}throw e}
 const latest=await db.from('xx_studio_items').select('signature:answer->aiCalibration->>signature').eq('id',w.task).maybeSingle();if(latest.error||latest.data?.signature!==t.answer.aiCalibration.signature)throw Error('评分模型已更新，请重新补评');
 const next=mergeAiRetry(old,fresh);delete next.aiError;delete next.aiRetryAt;delete next.aiRetryAttempts;delete next.providerCode
 if(automatic&&next.pending===old.pending){next.aiRetryAttempts=8;next.aiError='needs_review'}
 await save(next)
 return {pending:next.pending,score:next.score,unchanged:next.pending===old.pending,model:fresh.model}
}
