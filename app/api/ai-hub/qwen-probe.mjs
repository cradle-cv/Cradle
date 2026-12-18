import {QWEN_FLASH,isQwenPilot} from '../../../lib/ai-hub.mjs'
import {gradeWithGate,gradeEvidence} from '../lulu-smart/ai-grade.mjs'

// Fixed synthetic grading check. No access to submissions or course materials.
export async function probeQwenGrade(db,stage,request=fetch,model=QWEN_FLASH){
 if(!isQwenPilot(model)||!['reference','source'].includes(stage))throw Error('invalid stage')
 const sample=align=>({paragraphs:[{id:1,text:'实训安排',align,runs:[{text:'实训安排',size:16}]}],images:[],tables:[]})
 const answer={gradingProfile:'strict',gradingModel:model,gradingRequirements:'仅评价标题段落居中。居中给100分，左对齐给0分。',criteria:[{category:'段落',label:'第1段必须居中，左对齐不得分',mode:'smart',pts:100}]}
 const reference=sample('center')
 const result=await gradeWithGate(db,answer,stage==='reference'?reference:sample('left'),{
  purpose:'qwen_'+stage,
  grade:(a,d)=>gradeEvidence(a,d,reference,{request,timeoutMs:20000})
 })
 return {model:result.model,stage,score:result.score,pending:result.pending,usage:result.usage,passed:result.pending===0&&result.score===(stage==='reference'?100:0)}
}
