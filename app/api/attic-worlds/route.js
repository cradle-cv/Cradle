import {requireUser} from '@/lib/serverAuth'

const fields='id,name,story,terrain,hue,seed,rings,moons,shared'
const reply=(value,status=200)=>Response.json(value,{status,headers:{'Cache-Control':'private, no-store'}})
async function resident(req){
 const a=await requireUser(req)
 if(a.error)return {error:reply({error:'登录后保存星球'},401)}
 if(!(a.user.level>=3))return {error:reply({error:'达到「入心」等级后可保存星球、探访邻居。'},403)}
 return a
}
export async function GET(req){
 const {db,user,error}=await resident(req)
 if(error)return error
 const [mine,others]=await Promise.all([
 db.from('attic_worlds').select(fields).eq('owner_id',user.id).maybeSingle(),
 db.from('attic_worlds').select(fields+',users!inner(username)').eq('shared',true).neq('owner_id',user.id).eq('users.status','active').gte('users.level',3).order('id')])
 if(mine.error||others.error)return reply({error:'星图暂时无法读取'},503)
 return reply({mine:mine.data,neighbors:others.data.map(({users,...planet})=>({...planet,author:users.username||'驻地住户'}))})
}
export async function POST(req){
 const {db,user,error}=await resident(req)
 if(error)return error
 const v=await req.json().catch(()=>null)
 if(!v||typeof v.name!=='string'||!v.name.trim()||v.name.length>24||typeof v.story!=='string'||v.story.length>120||
 !['rings','shared'].every(k=>typeof v[k]==='boolean')||Object.entries({terrain:4,hue:359,seed:999999,moons:3}).some(([k,max])=>!Number.isInteger(v[k])||v[k]<0||v[k]>max))return reply({error:'请检查星球名称与外观设置'},400)
 const {name,story,terrain,hue,seed,rings,moons,shared}=v
 const r=await db.from('attic_worlds').upsert({owner_id:user.id,name:name.trim(),story:story.trim(),terrain,hue,seed,rings,moons,shared,updated_at:new Date().toISOString()},{onConflict:'owner_id'}).select(fields).single()
 return r.error?reply({error:'保存失败，请重试'},500):reply(r.data)
}
