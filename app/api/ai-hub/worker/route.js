import {recoveryScope,recoverSeed} from '../seed-recovery.mjs'
import {createHash} from 'node:crypto'
import {serviceDb} from '@/lib/serverAuth'
import {recoverWork} from '../../lulu-smart/recover-work.mjs'
import {SEED_MINI,modelConfigured} from '../../../../lib/ai-hub.mjs'
import {probeSeedGrade} from '../seed-probe.mjs'
import {aiFailureCode} from '../../lulu-smart/ai-grade.mjs'
export const runtime='nodejs'
export const maxDuration=60
export async function POST(req){
 const db=serviceDb()
 let token,claimed=false,status='idle'
 try{
  const {ticket,probe,recovery}=await req.json()
  if(recovery!==undefined&&(probe!==undefined||!recoveryScope(recovery)))return Response.json({error:'invalid recovery'},{status:400})
  // Bind one-time test tickets to the exact fixture. Production job tickets cannot run probes.
  if(probe!==undefined&&!['reference','source'].includes(probe))return Response.json({error:'invalid probe'},{status:400})
  const prefix=recovery?recoveryScope(recovery):probe?'seed-check:'+probe+':':''
  if(typeof ticket!=='string'||!/^[a-f0-9-]{36}$/.test(ticket))return Response.json({error:'invalid ticket'},{status:403})
  const now=new Date().toISOString()
  const {data:p,error}=await db.from('cradle_ai_hub_tickets').update({used_at:now}).eq('ticket_hash',createHash('sha256').update(prefix+ticket).digest('hex')).is('used_at',null).gt('expires_at',now).select('ticket_hash').maybeSingle()
  if(error||!p)return Response.json({error:'invalid ticket'},{status:403})
  if(recovery)return Response.json(await recoverSeed(db,recovery))
  if(probe){
   if(!modelConfigured(SEED_MINI))return Response.json({status:'not_configured'},{status:503})
   return Response.json(await probeSeedGrade(db,probe))
  }
  token=crypto.randomUUID()
  const lock=await db.from('cradle_ai_hub_settings').update({worker_token:token,worker_until:new Date(Date.now()+90000).toISOString()}).eq('id',1).eq('auto_enabled',true).lte('worker_until',now).select('id').maybeSingle()
  if(lock.error||!lock.data)return Response.json({status:'paused_or_busy'})
  claimed=true
  const {data,error:qe}=await db.rpc('cradle_ai_hub_next',{p_task:null,p_auto:true})
  if(qe)throw Error('queue unavailable')
  if(!data?.length)return Response.json({status:'idle'})
  const result=await recoverWork(db,data[0].work_id,{automatic:true})
  status=result.pending?'partial':'completed'
  return Response.json({status})
 }catch(e){status=aiFailureCode(e);return Response.json({status},{status:503})}
 finally{if(claimed)await db.from('cradle_ai_hub_settings').update({worker_token:null,worker_until:new Date().toISOString(),last_worker_at:new Date().toISOString(),last_worker_status:status}).eq('id',1).eq('worker_token',token)}
}
