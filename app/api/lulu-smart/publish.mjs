import {isPaidModel} from '../../../lib/ai-hub.mjs'
import {teacherApproval,validProfile,modelConfigured} from './ai-grade.mjs'

export function publishAnswer(bank,owner,data,issues){
 const original=bank.answer
 if(!issues.length)return original
 if(validProfile(original.gradingProfile))throw Error('AI评分确认已失效，请重新确认启用。')
 if(data.revision!==bank.bank_revision)throw Error('题目已修改，请刷新题库')
 const {unverified, ...answer}=original
 if(data.reviewMode==='manual'&&data.confirmReview===true){
  const pending=new Set(issues.map(x=>x.index))
  return {...answer,criteria:answer.criteria.map((c,i)=>pending.has(i)?{...c,mode:'manual'}:c)}
 }
 if(data.reviewMode!=='ai'||data.confirmSmart!==true||!validProfile(data.profile))throw Error('请刷新题库并选择智能评分模式，未更改评分项。')
 if(!modelConfigured(data.model))throw Error('请选择已配置的智能评分模型')
 if(isPaidModel(data.model)&&data.confirmPaid!==true)throw Error('请确认使用所选计量模型')
 const next={...answer,gradingProfile:data.profile,gradingModel:data.model,gradingRequirements:bank.body}
 next.aiCalibration=teacherApproval(next,owner)
 return next
}

// A legacy publication may have converted unresolved automatic items to manual.
// Never use an edited rubric or a different document to restore an issued task.
export function matchesLegacyTask(bank,task,issues){
 const a=task?.answer,b=bank.answer
 if(!issues.length||!a||JSON.stringify(a.unverified)!==JSON.stringify(issues)||a.gradingProfile||task.body!==bank.body||!a.criteria?.length||
    a.masterDoc?.file!==b.masterDoc?.file||a.sourceDoc?.file!==b.sourceDoc?.file||
    a.criteria.length!==b.criteria.length)return false
 const pending=new Set(issues.map(x=>x.index))
 return b.criteria.every((c,i)=>{
  const previous=a.criteria[i]
  return previous?.mode===(pending.has(i)?'manual':c.mode)&&
   ['category','label','pts','target','expected','rule'].every(k=>JSON.stringify(previous[k])===JSON.stringify(c[k]))
 })
}
