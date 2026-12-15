import {createHash} from 'node:crypto'
import {createClient} from '@supabase/supabase-js'
import {gradeWithGate,teacherApproval,aiFailureCode} from '../lulu-smart/ai-grade.mjs'
export const runtime='nodejs'
export const maxDuration=60
// Database-issued, single-use maintenance tickets. No student submissions or arbitrary inputs.
export async function POST(req){
 try{
 const {ticket}=await req.json()
 if(typeof ticket!=='string'||!/^[a-f0-9-]{36}$/.test(ticket))return Response.json({error:'invalid ticket'},{status:403})
 const db=createClient(process.env.NEXT_PUBLIC_SUPABASE_URL,process.env.SUPABASE_SERVICE_ROLE_KEY,{auth:{persistSession:false}})
 const now=new Date().toISOString()
 const {data:p,error}=await db.from('lulu_ai_probe').update({used_at:now}).eq('ticket_hash',createHash('sha256').update(ticket).digest('hex')).is('used_at',null).gt('expires_at',now).select('bank_id,bank_revision,model,stage').maybeSingle()
 if(error||!p)return Response.json({error:'invalid or consumed ticket'},{status:403})
 const {data:b}=await db.from('lulu_office_bank').select('answer,body,bank_revision').eq('id',p.bank_id).eq('bank_revision',p.bank_revision).is('bank_deleted_at',null).maybeSingle()
 if(!b||!b.answer?.criteria||!b.answer?.gradingProfile)return Response.json({error:'bank changed'},{status:409})
 const a={...b.answer,gradingModel:p.model,gradingRequirements:b.body}
 const signature=teacherApproval(a,'maintenance-probe').signature
 try{const result=await gradeWithGate(db,a,p.stage==='reference'?a.masterDoc:a.sourceDoc);return Response.json({model:p.model,stage:p.stage,bankRevision:b.bank_revision,signature,oldSignature:b.answer.aiCalibration?.signature,autoTotal:a.criteria.filter(c=>c.mode!=='manual').reduce((n,c)=>n+c.pts,0),score:result.score,pending:result.pending,usage:result.usage,uncertainItems:result.details.filter(d=>d.pending).map(d=>({key:d.key,label:d.label,points:d.total,reason:d.checks?.[0]?.actual}))})}
 catch(e){return Response.json({model:p.model,stage:p.stage,error:aiFailureCode(e),providerCode:e.providerCode||null,retryAt:e.retryAt||null},{status:503})}
 }catch{return Response.json({error:'diagnostic unavailable'},{status:500})}
}
