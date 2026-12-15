// Server-only model catalog; identifiers are allowlisted, API keys never returned.
export const MODELS=Object.freeze({
 'glm-4.7-flash':{name:'GLM-4.7-Flash',provider:'Zhipu',key:'ZHIPU_API_KEY',endpoint:'https://open.bigmodel.cn/api/paas/v4/chat/completions',paid:false,gate:1},
 'glm-4.5-flash':{name:'GLM-4.5-Flash',provider:'Zhipu',key:'ZHIPU_API_KEY',endpoint:'https://open.bigmodel.cn/api/paas/v4/chat/completions',paid:false,gate:2},
 'deepseek-flash':{name:'DeepSeek Flash',provider:'DeepSeek',key:'DEEPSEEK_API_KEY',endpoint:'https://api.deepseek.com/chat/completions',paid:true,gate:3,monthlyCallCap:100}
})
export const validModel=m=>typeof m==='string'&&Object.hasOwn(MODELS,m)
export const modelConfigured=m=>validModel(m)&&!!process.env[MODELS[m].key]
export function publicModels(){return Object.entries(MODELS).map(([id,m])=>({id,name:m.name,provider:m.provider,paid:m.paid,gate:m.gate,configured:modelConfigured(id),monthlyCallCap:m.monthlyCallCap??null}))}
export async function callModel(model,messages,{request=fetch,timeoutMs=24000,maxTokens=4000}={}){
 if(!modelConfigured(model))throw Error('未配置所选AI评分服务')
 const spec=MODELS[model]
 const r=await request(spec.endpoint,{method:'POST',signal:AbortSignal.timeout(timeoutMs),headers:{Authorization:'Bearer '+process.env[spec.key],'Content-Type':'application/json'},body:JSON.stringify({model,thinking:{type:'disabled'},temperature:0.1,max_tokens:maxTokens,messages})})
 if(!r.ok){let providerCode=null;try{const b=await r.json();const c=String(b?.error?.code??b?.code??'');if(/^[A-Za-z0-9_]{1,32}$/.test(c))providerCode=c}catch{}const e=Error('AI模型服务暂不可用（HTTP '+r.status+'）');e.status=r.status;e.providerCode=providerCode;const h=r.headers?.get('retry-after');e.retryAfter=h&&/^\d+$/.test(h)?Number(h):0;throw e}
 const response=await r.json()
 return {content:response.choices?.[0]?.message?.content,usage:{input:response.usage?.prompt_tokens??null,output:response.usage?.completion_tokens??null}}
}
export async function getHubDefault(db){const {data,error}=await db.from('cradle_ai_hub_settings').select('default_model').eq('id',1).maybeSingle();return !error&&validModel(data?.default_model)?data.default_model:'glm-4.7-flash'}
