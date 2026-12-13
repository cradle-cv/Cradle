// Saving a bank entry preserves the requested grading modes. Publishing
// requires passing reference checks or explicit consent to review those items.
export function auditCriteria(answer,gradeCriteria){
 if(!answer?.criteria?.some(x=>x.mode!=='manual'))return []
 const master=answer.masterDoc
 if(!master?.file)throw Error('缺少完成版，无法验证智能评分')
 const fileName=/WORD2\.DOCX/i.test(answer.criteria[0]?.label||'')?'WORD2.DOCX':master.name
 const result=gradeCriteria(answer,master.file,fileName,true)
 return answer.criteria.flatMap((x,i)=>{
   const d=result?.details?.[i]
   if(x.mode==='manual'||(d && !d.pending && d.checks?.length && d.matched===x.pts))return []
   const reason=d?.checks?.find(c=>!c.ok)?.where || '暂缺可用规则'
   return [{index:i,label:x.label,pts:x.pts,reason}]
 })
}
