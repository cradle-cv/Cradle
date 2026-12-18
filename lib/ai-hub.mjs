// Server-only model catalog; identifiers are allowlisted, API keys never returned.
export const QWEN_FLASH='qwen3.8-flash'
export const QWEN_PLUS='qwen3.7-plus'
export const isQwenPilot=model=>model===QWEN_FLASH||model===QWEN_PLUS
const qwenWorkspace=()=>process.env.DASHSCOPE_BEIJING_WORKSPACE?.trim()||''
const validWorkspace=id=>/^ws-[a-z0-9][a-z0-9-]{0,59}$/.test(id)
export const SEED_MINI='doubao-seed-2-0-mini-260428'
export const MODELS=Object.freeze({
 'glm-4.7-flash':{name:'GLM-4.7-Flash',provider:'Zhipu',key:'ZHIPU_API_KEY',endpoint:'https://open.bigmodel.cn/api/paas/v4/chat/completions',paid:false,gate:1},
 'glm-4.5-flash':{name:'GLM-4.5-Flash',provider:'Zhipu',key:'ZHIPU_API_KEY',endpoint:'https://open.bigmodel.cn/api/paas/v4/chat/completions',paid:false,gate:2},
 [SEED_MINI]:{name:'豆包 Seed 2.0 Mini',provider:'火山方舟',key:'ARK_API_KEY',endpoint:'https://ark.cn-beijing.volces.com/api/v3/chat/completions',paid:true,gate:4},
 [QWEN_FLASH]:{name:'千问 3.8 Flash（免费试跑）',provider:'阿里云百炼',key:'DASHSCOPE_38_API_KEY',paid:true,gate:5,monthlyCallCap:30},
 [QWEN_PLUS]:{name:'千问 3.7 Plus（免费试跑）',provider:'阿里云百炼',key:'DASHSCOPE_PLUS_API_KEY',paid:true,gate:6,monthlyCallCap:30},
 'deepseek-flash':{name:'DeepSeek Flash',provider:'DeepSeek',key:'DEEPSEEK_API_KEY',endpoint:'https://api.deepseek.com/chat/completions',paid:true,gate:3,monthlyCallCap:100}
})
export const validModel=m=>typeof m==='string'&&Object.hasOwn(MODELS,m)
export const isPaidModel=m=>validModel(m)&&MODELS[m].paid
export function modelConfigured(m){
 if(!validModel(m))return false
 const key=process.env[MODELS[m].key]?.trim()
 if(isQwenPilot(m))return /^sk-ws-[A-Za-z0-9._-]{28,}$/.test(key||'')&&validWorkspace(qwenWorkspace())
 return !!key && (m!==SEED_MINI || !/^(?:api-key-\d{8,}|<?YOUR_API_KEY>?)$/i.test(key))
}
export function publicModels(){return Object.entries(MODELS).map(([id,m])=>({id,name:m.name,provider:m.provider,paid:m.paid,gate:m.gate,configured:modelConfigured(id),monthlyCallCap:m.monthlyCallCap??null}))}
export async function callModel(model,messages,{request=fetch,timeoutMs=24000,maxTokens=4000}={}){
 if(!modelConfigured(model))throw Error('未配置所选AI评分服务')
 const spec=MODELS[model]
 const qwen=isQwenPilot(model)
 const endpoint=qwen?'https://'+qwenWorkspace()+'.cn-beijing.maas.aliyuncs.com/compatible-mode/v1/chat/completions':spec.endpoint
 const body=JSON.stringify({model,...(qwen?{enable_thinking:false}:{thinking:{type:'disabled'}}),temperature:0.1,max_tokens:qwen?Math.min(1200,maxTokens):maxTokens,messages})
 if(qwen&&Buffer.byteLength(body,'utf8')>16000)throw Error('千问免费试跑输入超过保护上限，请缩短证据')
 const r=await request(endpoint,{method:'POST',redirect:'error',signal:AbortSignal.timeout(timeoutMs),headers:{Authorization:'Bearer '+process.env[spec.key].trim(),'Content-Type':'application/json'},body})
 if(!r.ok){let providerCode=null;try{const b=await r.json();const c=String(b?.error?.code??b?.code??'');if(/^[A-Za-z0-9_]{1,32}$/.test(c)||(qwen&&c==='AllocationQuota.FreeTierOnly'))providerCode=c}catch{}const e=Error('AI模型服务暂不可用（HTTP '+r.status+'）');e.status=r.status;e.providerCode=providerCode;const h=r.headers?.get('retry-after');e.retryAfter=h&&/^\d+$/.test(h)?Number(h):0;throw e}
 const response=await r.json()
 if(qwen&&response.choices?.[0]?.finish_reason!=='stop')throw Error('千问未完整返回结果，请核对输入及输出长度')
 if(model===SEED_MINI&&response.choices?.[0]?.finish_reason!=='stop')throw Error('豆包未完整返回结果，请核对输入及输出长度')
 return {content:response.choices?.[0]?.message?.content,usage:{input:response.usage?.prompt_tokens??null,output:response.usage?.completion_tokens??null}}
}
export async function getHubDefault(db){const {data,error}=await db.from('cradle_ai_hub_settings').select('default_model').eq('id',1).maybeSingle();return !error&&validModel(data?.default_model)?data.default_model:'glm-4.7-flash'}
