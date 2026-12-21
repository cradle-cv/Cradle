'use client'
import {checkWord,uploadWord} from '../../lib/office-files.mjs'
import GradePicker from './GradePicker'
import BatchReview from './BatchReview'
import {attempts} from './manual-grades.mjs'
import AssignmentQR,{assignmentUrl} from '../components/AssignmentQR'
import ScoreFeedback,{ManualScore,scoreSummary} from './ScoreFeedback'
import {useEffect,useState} from 'react'
import './office-bank.css'
const labels={text:'段落文字与顺序',align:'段落对齐',font:'字号、加粗和倾斜',tables:'表格结构与文字',pics:'图片顺序与环绕'}
const url=id=>assignmentUrl(id,location.origin)
async function api(action,data={}){const path=['list','results'].includes(action)?'xiaoxin-studio':'lulu-smart';const r=await fetch('/api/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token:localStorage.getItem('xiaoxin:admin'),action,data})});let j;try{j=await r.json()}catch{throw Error('请求失败，请检查网络及文件大小')}if(!r.ok){const e=Error(j.error);e.code=j.code;e.providerCode=j.providerCode;e.retryAt=j.retryAt;throw e}return j}
async function encode(f){if(!f||!f.name.toLowerCase().endsWith('.docx')||f.size>2097152)throw Error('请选择 2 MB 以内的 .docx');return {name:f.name,file:await new Promise((ok,no)=>{let r=new FileReader;r.onload=()=>ok(r.result.split(',')[1]);r.onerror=no;r.readAsDataURL(f)})}}
function download(d){if(!d)throw Error('本题没有上传完成版');const a=document.createElement('a');a.download=d.name;a.href='data:application/octet-stream;base64,'+d.file;a.click()}
function categories(result,cats){
 const groups=new Map();for(const [i,d] of (result.details||[]).entries()){const name=cats?.[i]||d.category||(d.label?.includes(' · ')?d.label.split(' · ')[0]:'');const group=name&&name!=='待归类'?name:labels[d.key]||('大项 '+(i+1));const unit=d.unit||'项',key=group+'|'+unit;const v=groups.get(key)||{name:group,unit,earned:0,total:0,wait:0};v.total+=Number(d.total)||0;if(d.pending)v.wait+=Number(d.total)||0;else v.earned+=Number(d.matched)||0;groups.set(key,v)}return [...groups.values()]
}
function AnswerDesk({task,gradeBatch,rows,cats,busy,save,downloadWork,choices,original,lock,refresh}){
 const [pick,P]=useState(''),[attempt,T]=useState('');const [page,setPage]=useState(1);const groups=attempts(rows);

 const pages=Math.ceil(groups.size/10),current=Math.min(page,pages),start=(current-1)*10;
 const flip=n=>{setPage(n);P('');T('')};
 if(!groups.size)return <p>尚未收到答卷。</p>;
 return <div className="of-overview"><style>{`.of-overview{margin:14px 0;padding:12px;background:#f4f8fc;border-radius:12px}.of-overview .of-student{border-top:1px solid #d7e3ef;padding:9px 0}.of-overview .of-summaryrow{display:grid;grid-template-columns:minmax(70px,.65fr) minmax(80px,1fr) minmax(200px,4fr) auto;gap:10px;align-items:center}.of-overview .of-summaryrow strong{color:#174d7b}.of-totals{display:flex;gap:5px;flex-wrap:wrap}.of-totals span{font-size:12px;background:white;border:1px solid #d5e5ef;border-radius:6px;padding:3px 6px}.of-history summary{cursor:pointer;color:#285886;padding:8px 0;font-weight:600}.of-history li{margin:5px 0}.of-overview .of-detail{padding:10px;background:white;border-radius:8px}@media(max-width:720px){.of-overview .of-summaryrow{grid-template-columns:1fr auto}.of-totals{grid-column:1/-1;grid-row:2}}`}</style><div style={{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:8}}><b>成绩概览 · 共 {groups.size} 人</b>{pages>1&&<nav aria-label="成绩翻页" style={{display:"flex",alignItems:"center",gap:8}}><button type="button" disabled={current===1} onClick={()=>flip(current-1)}>上一页</button><span aria-live="polite">第 {current} / {pages} 页</span><button type="button" disabled={current===pages} onClick={()=>flip(current+1)}>下一页</button></nav>}</div>
 <GradePicker task={task} rows={rows} choices={choices} original={original} lock={lock} refresh={refresh} api={api} busy={busy}>
 {single=><><BatchReview rows={rows} title={task.title} labels={labels} busy={busy} save={gradeBatch}/>{[...groups].slice(start,start+10).map(([key,ws])=>{const best=ws[0],open=pick===key,w=open&&ws.find(v=>v.id===attempt)||best;return <div className="of-student" key={key}><div className="of-summaryrow"><b>{best.student_name}</b><strong>{scoreSummary(best.result)}</strong><div className="of-totals">{best.result.teacherTotal&&<span>教师总评</span>}{categories(best.result,cats).map(g=><span key={g.name+g.unit}>{g.name} {g.wait===g.total&&g.wait?'待评':Number(g.earned.toFixed(1))+' / '+g.total+' '+g.unit}{g.wait>0&&g.wait<g.total?'（部分待评）':''}</span>)}</div><button type="button" aria-expanded={open} onClick={()=>{P(open?'':key);T('')}}>{open?'收起':'查看明细'}</button></div>{open&&<div className="of-detail" key={w.id}>{ws.length>1&&<label>查看提交记录 <select value={w.id} onChange={e=>T(e.target.value)}>{ws.map(v=><option key={v.id} value={v.id}>{v===best?'当前计分 · ':''}{new Date(v.created_at).toLocaleString()} · {scoreSummary(v.result)}</option>)}</select></label>}{w.result?.details?.some(d=>d.pending&&d.smartPending&&!d.teacherMarked)&&single(w)}<ManualScore key={w.result.reviewVersion||'initial'} work={w} labels={labels} busy={busy} onSave={save}/><ScoreFeedback result={w.result} labels={labels}/><button onClick={()=>downloadWork(w.id)}>下载答卷</button></div>}</div>})}</>}
 </GradePicker></div>
}
const profiles={strict:'严格模式',standard:'标准模式',loose:'宽松模式',visual:'效果优先'}
const seedMini='doubao-seed-2-0-mini-260428'
const aiModels={[seedMini]:'豆包 Seed 2.0 Mini（按量计费）','glm-4.7-flash':'GLM-4.7-Flash（免费）','glm-4.5-flash':'GLM-4.5-Flash（免费备用）','deepseek-flash':'DeepSeek Flash（按量计费）'}
function available(m){return m.configured&&m.left!==0&&!m.cooldown}
function initialModel(r,models){
 if(r.gradingProfile)return r.gradingModel||'glm-4.7-flash'
 const def=models.find(m=>m.id===r.defaultGradingModel&&available(m))
 return def?.id||models.find(m=>available(m)&&!m.paid)?.id||''
}
function modelName(m){
 return m.name+(m.left===0?'（本月额度已用完）':m.cooldown?'（限流中）':m.pilot?'':m.paid?'（按量计费）':'（免费）')
}
function PublishForm({r,busy,run,models,open,toggle,name,nameSet,needsAI,settings,change,done,task}){
 const [manual,setManual]=useState(false)
 const [local,setLocal]=useState({profile:'standard',model:initialModel(r,models)})
 const {profile,model}=task?local:settings
 const update=task?setLocal:change
 const selected=models.find(m=>m.id===model&&available(m))
 const ai=needsAI&&!manual
 function submit(e){
  e.preventDefault()
  if(ai&&(!selected||!window.confirm((task?'为原作业「'+task.title+'」启用':'确认发布并启用')+profiles[profile]+' · '+modelName(selected)+'？学生提交后自动评分，文档结构和评分依据将发送至所选模型。'+(selected.paid&&!selected.pilot?'将按量计费。':'')+'仅本次作业生效，已指定的教师复核项保留。')))return
  const args=ai?{reviewMode:'ai',profile,model,confirmSmart:true,confirmPaid:!!selected.paid}:needsAI?{reviewMode:'manual',confirmReview:true}:{}
  run(async()=>{const id=await api(task?'bankActivate':'bankPublish',{id:r.id,title:name,task:task?.id,revision:r.bank_revision,...args});await done(id)})
 }
 if(!open)return <button className="primary" disabled={busy} onClick={()=>{setManual(false);toggle(true)}}>{task?'原作业启用智能评分':'布置新作业'}</button>
 return <form onSubmit={submit}>
  {!task&&<label>作业名称（可填写班级或批次）<input autoFocus required maxLength={120} value={name} onChange={e=>nameSet(e.target.value)}/></label>}
  {needsAI&&<div className="of-ai-step">
   <label>评分方式 <select disabled={busy} value={manual?'manual':profile} onChange={e=>{const v=e.target.value;setManual(v==='manual');if(v!=='manual')update({model,profile:v})}}>
    {Object.entries(profiles).map(([v,label])=><option key={v} value={v}>智能评分 · {label}</option>)}
    {!task&&<option value="manual">仅将程序未识别的 {r.review.length} 项交给教师复核</option>}
   </select></label>
   {ai?<><label>评分模型 <select required disabled={busy} value={model} onChange={e=>update({profile,model:e.target.value})}>
    <option value="">请选择评分模型</option>{models.map(m=><option key={m.id} value={m.id} disabled={!available(m)}>{modelName(m)}</option>)}</select></label>
    <small>{task?'仅限尚未收到答卷且与题库内容一致的作业。保留原学生链接。':'可直接发布，也可先做对照试评。'}程序未识别的 {r.review.length} 项由 AI 评分。模型暂不可用时保留答卷，等待补评。</small></>:<small>本次将有 {r.review.reduce((s,x)=>s+x.pts,0)} 分转为教师复核。</small>}
  </div>}
  {!r.gradingProfile&&r.wordProgram==='word-thesis-v1'&&<p>标准评分 · Word 程序逐项核分，无需选择模型</p>}
  {r.gradingProfile&&<p>已启用智能评分 · {profiles[r.gradingProfile]} · {models.find(m=>m.id===(r.gradingModel||'glm-4.7-flash'))?.name||r.gradingModel}</p>}
  <button className="primary" disabled={busy||(ai&&!selected)}>{task?'确认启用并保留原链接':ai?'确认发布并启用智能评分':'确认发布'}</button><button disabled={busy} type="button" onClick={()=>toggle(false)}>取消</button>
 </form>
}
function AiPanel({r,busy,run,refresh,gradingModels,options,change}){
 const mode=options?.profile||r.gradingProfile||(/简历/.test(r.title)?'visual':'standard'), [trial,setTrial]=useState(null),[sample,setSample]=useState(null),[sampleResult,setSampleResult]=useState(null)
 const model=options?.model||initialModel(r,gradingModels)
 const setModel=model=>change({model,profile:mode}), setMode=profile=>change({model,profile})
 useEffect(()=>{setTrial(null);setSampleResult(null);setTrialError(null)},[mode,model])
 const choices=gradingModels.filter(m=>m.configured)
 const label=id=>gradingModels.find(m=>m.id===id)?.name||aiModels[id]||id
 const effective=choices.some(m=>m.id===model&&available(m))?model:''
 const requiresConfirm=!!gradingModels.find(m=>m.id===effective)?.paid
 const trialNames=new Set(['qwen3.8-flash','qwen3.7-plus'])
 const [expanded,setExpanded]=useState(()=>!r.gradingProfile&&(/简历/.test(r.title)||!!r.review?.length))
 const [progress,setProgress]=useState(''),[trialError,setTrialError]=useState(null)
 const report=e=>setTrialError({message:e.message||'试评失败',code:e.code,providerCode:e.providerCode,retryAt:e.retryAt})
 const compare=()=>{if(requiresConfirm&&!window.confirm('本次对照试评将调用 '+label(effective)+' 两次'+(trialNames.has(effective)?'，百炼免费额度用完即停':'')+'。继续？'))return;return run(async()=>{setTrial(null);setTrialError(null);setProgress('正在试评完成版（1/2）…');try{const args={id:r.id,revision:r.bank_revision,profile:mode,model:effective,confirmPaid:requiresConfirm,apply:false};const a=await api('bankAiTrial',{...args,stage:'reference'});setTrial({reference:a.result});setProgress('完成版已评分，正在试评原稿（2/2）…');const b=await api('bankAiTrial',{...args,stage:'source'});const manual=100-a.autoTotal;const passed=a.autoTotal>0&&a.result.pending===manual&&b.result.pending===manual&&a.result.score>=a.autoTotal*.9&&b.result.score<=a.autoTotal*.75&&a.result.score-b.result.score>=a.autoTotal*.15;setTrial({reference:a.result,source:b.result,passed})}catch(e){report(e)}finally{setProgress('')}})}
 const trySample=()=>{if(requiresConfirm&&!window.confirm('本次试评使用 '+label(effective)+(trialNames.has(effective)?'，百炼免费额度用完即停':'')+'。继续？'))return;return run(async()=>{setSampleResult(null);setTrialError(null);setProgress('正在试评所选文档…');try{const d=sample.size>2097152?await uploadWord(api,sample,'试评文档',{},setProgress):await encode(sample);setSampleResult(await api('bankAiSample',{id:r.id,revision:r.bank_revision,profile:mode,model:effective,confirmPaid:requiresConfirm,...(d.upload?{sample:d}:{file:d.file})}))}catch(e){report(e)}finally{setProgress('')}})}
 const enable=()=>{const tested=trial?.passed||sampleResult?.details?.length
 if(!window.confirm((tested?'':'当前设置尚未通过对照试评。')+'确认启用「'+profiles[mode]+' · '+modelName(choices.find(m=>m.id===effective))+'」？今后新布置的作业将使用此模式，已布置的作业不变。'))return;run(async()=>{await api('bankAiConfirm',{id:r.id,revision:r.bank_revision,profile:mode,model:effective,confirmPaid:requiresConfirm,confirmed:true});setExpanded(false);await refresh()})}
 return <details className="of-history of-ai-panel" open={expanded} onToggle={e=>setExpanded(e.currentTarget.open)}>
  <summary>可选 AI 评分 · {r.gradingProfile?'已启用 · '+profiles[r.gradingProfile]:r.review?.length?'可在布置时直接启用':'未启用'}</summary>
  <p>AI读取Word文字与格式结构证据（不含实际页面截图），经过有限脱敏的文档信息将交由现有AI服务评分。请勿上传含敏感个人信息的试评文档。</p>
  {r.gradingProfile&&<p className="of-ai-status">已启用：{profiles[r.gradingProfile]} · {label(r.gradingModel||'glm-4.7-flash')} · {r.aiCalibration?.method==='teacher-confirmed'?'教师确认':'自动对照校准'}。旧程序核验不参与AI评分。</p>}
  <div className="of-ai-mode"><label>评分模式 <select value={mode} disabled={busy} onChange={e=>{setMode(e.target.value);setTrial(null);setSampleResult(null);setTrialError(null)}}>{Object.entries(profiles).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>{effective===seedMini&&<small>火山方舟 260428 · 按量计费。试评及正式评分会提交文档结构与评分依据，请先核对脱敏情况。</small>}{effective==='deepseek-flash'&&<small>使用现有DeepSeek账户按量计费，本月最多100次评分请求；试评也计入。请确认后使用。</small>}</div>
  <div className="of-ai-step"><strong>1. 体验评分（可选）</strong><small>任选一种试评方式，不修改题库或学生成绩。</small>
   <div className="of-ai-actions"><label>评分模型 <select aria-label="本次试评模型" value={effective} disabled={busy||!choices.length} onChange={e=>{setModel(e.target.value);setTrial(null);setSampleResult(null);setTrialError(null)}}>{!effective&&<option value="">{choices.length?'请选择已配置模型':'暂无已配置模型'}</option>}{choices.map(m=><option key={m.id} value={m.id} disabled={!available(m)}>{modelName(m)}</option>)}</select></label><button type="button" disabled={busy||!effective} onClick={compare}>{progress&&progress.includes('1/2')||progress&&progress.includes('2/2')?'对照试评中…':'AI 对照试评'}</button><small>比较原稿和完成版</small></div>
   <div className="of-ai-upload"><input aria-label="选择试评Word文档" type="file" accept=".docx" disabled={busy} onChange={e=>{setSample(e.target.files[0]||null);setSampleResult(null)}}/><button type="button" disabled={busy||!sample||!effective} onClick={trySample}>试评此文档</button></div>
   {sample&&<small className="of-ai-filename" title={sample.name}>{sample.name}</small>}
   {progress&&<p className="of-ai-progress" role="status">{progress}</p>}{trialError&&<div className="of-ai-error" role="alert"><strong>AI试评未完成</strong><p>{trialError.code==='rate_limit'||trialError.code==='cooldown'?'所选模型服务正在限流，请切换另一评分模型后重新试评。':trialError.code==='busy'?'目前有其他评分请求正在处理，请稍后重试。':trialError.message}</p>{trialError.providerCode&&<small>服务商错误码：{trialError.providerCode}</small>}{trialError.retryAt&&<small>最早可再次尝试：{new Date(trialError.retryAt).toLocaleTimeString()}</small>}<small>试评失败不会修改已保存的题库配置及作业成绩。</small></div>}{trial&&<section className="of-ai-result" aria-live="polite"><b>{!trial.source?'完成版已取得评分，原稿尚未完成':trial.passed?'对照试评通过':'对照试评未达到自动校准门槛，请核对结果'}</b><p>完成版 {trial.reference.score} 分（待评 {trial.reference.pending} 分）{trial.source&&' · 原稿 '+trial.source.score+' 分（待评 '+trial.source.pending+' 分）'}</p><details><summary>查看完成版逐项得分</summary><ScoreFeedback result={trial.reference} labels={labels}/></details>{trial.source&&<details><summary>查看原稿逐项得分</summary><ScoreFeedback result={trial.source} labels={labels}/></details>}</section>}
   {sampleResult&&<section className="of-ai-result" aria-live="polite"><strong>AI试评：{scoreSummary(sampleResult)}</strong><details><summary>查看逐项得分及依据</summary><ScoreFeedback result={sampleResult} labels={labels}/></details></section>}
  </div>
  <div className="of-ai-step"><strong>2. 为今后的新作业启用</strong><small>可直接启用，建议先试评。已发布的作业请在「已布置」中单独切换。</small><button type="button" className="primary" disabled={busy||!effective} onClick={enable}>{r.gradingProfile===mode&&(r.gradingModel||'glm-4.7-flash')===effective?'重新确认当前模式':'确认并启用AI评分'}</button></div>
 </details>
}
export default function OfficeBank(){const [view,V]=useState('题库'),[rows,R]=useState([]),[example,E]=useState(null),[busy,B]=useState(false),[notice,M]=useState(''),[link,L]=useState(''),[title,T]=useState(''),[brief,Q]=useState(''),[src,S]=useState(null),[master,F]=useState(null),[ks,K]=useState(['align','font']),[sub,H]=useState(null)
const [banks,bankSet]=useState([]),[filter,filterSet]=useState(''),[pub,pubSet]=useState(''),[name,nameSet]=useState('');const visibleTasks=rows.filter(r=>!filter||r.office_bank_id===filter||'task:'+r.id===filter);
const [options,setOptions]=useState({}),[activate,setActivate]=useState('')
function restoreControls(t){
 if(!t.gradingProfile&&t.wordProgram==='word-thesis-v1')return <p>标准评分 · Word 程序逐项核分 · 提交即出分</p>
 if(t.gradingProfile)return <p>智能评分 · {profiles[t.gradingProfile]} · {gradingModels.find(m=>m.id===(t.gradingModel||'glm-4.7-flash'))?.name||t.gradingModel}</p>
 const r=banks.find(x=>x.id===t.office_bank_id)
 if(t.bank_deleted_at||!r||!t.review?.length)return null
 return <PublishForm key={'activate:'+t.id} r={{...r,review:t.review,gradingProfile:null,defaultGradingModel:r.gradingModel||r.defaultGradingModel}} task={t} needsAI busy={busy} run={run} models={gradingModels}
  open={activate===t.id} toggle={show=>setActivate(show?t.id:'')} done={async()=>{setActivate('');H(null);await refresh();M('原作业已启用智能评分，学生链接不变。')}}/>
}
function publishControls(r){
 const needsAI=!r.builtin&&!r.gradingProfile&&!!r.review?.length
 const chosen=options[r.id]||{}
 const settings={profile:chosen.profile||(/简历/.test(r.title)?'visual':'standard'),model:chosen.model||initialModel(r,gradingModels)}
 return <PublishForm key={'publish:'+r.id+':'+r.bank_revision} r={r} busy={busy} run={run} models={gradingModels}
  open={pub===r.id} toggle={show=>{pubSet(show?r.id:'');nameSet(r.title)}} name={name} nameSet={nameSet}
  needsAI={needsAI} settings={settings} change={value=>setOptions(old=>({...old,[r.id]:value}))}
  done={async id=>{pubSet('');filterSet(r.id);await published(id)}}/>
}
function showTasks(id){filterSet(id);H(null);L('');V('已布置')}
const [editing,setEditing]=useState(null);
function reset(){setEditing(null);T('');Q('');S(null);F(null);D(null)}
function asFile(d){return new File([Uint8Array.from(atob(d.file),c=>c.charCodeAt(0))],d.name,{type:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'})}
async function openEdit(r){const d=await api('bankEdit',{id:r.id});reset();setEditing(d);T(d.title);Q(d.body);if(d.full){S(asFile(d.source));F(asFile(d.final));D({targets:d.targets,items:d.criteria.map((x,i)=>({...x,mode:x.mode==='docEvidence'?'smart':x.mode,recognized:x.mode!=='manual'&&!d.review?.some(y=>y.index===i)?x.label:null}))})}V('建题');M('修改只用于今后布置的新作业。')}
async function remove(r){if(!window.confirm('从题库删除《'+r.title+'》？已布置作业仍可收卷和查看成绩。'))return;await api('bankRemove',{id:r.id,revision:r.bank_revision});L('');await refresh();M('已从题库删除。')}
const [draft,D]=useState(null);const modes={manual:'教师复核',smart:'标准评分',family:'字体名称',size:'字号（磅）',color:'文字颜色',align:'段落对齐',bold:'加粗',italic:'倾斜'};function edit(i,patch){D(d=>({...d,items:d.items.map((x,j)=>j===i?{...x,...patch}:x)}))};
async function documents(){
 checkWord(src,'原稿')
 checkWord(master,'完成版')
 if(src.size+master.size<=2900000&&Math.max(src.size,master.size)<=2097152)return Promise.all([encode(src),encode(master)])
 return [await uploadWord(api,src,'原稿',{},M),await uploadWord(api,master,'完成版',{},M)]
}
async function generate(){
 if(!brief.trim())throw Error('请填写排版要求')
 const [source,final]=await documents()
 M('正在生成评分草案…')
 let d=await api('draftRubric',{body:brief,source,final});D({...d,items:d.items.map(x=>({...x,recognized:x.mode==='docEvidence'?x.label:null,mode:'smart'}))});M(d.ai?'AI 草案已生成，请确认评分方式与分值。':'AI 暂不可用，已按原文分行，可手动分类编辑。')}
async function run(fn){B(true);M('');try{await fn()}catch(e){M(e.message||'操作失败')}finally{B(false)}}
const [gradingModels,setGradingModels]=useState([])
async function refresh(){const d=await api('bankList');bankSet(d.banks);R(d.tasks);setGradingModels(d.gradingModels||[])}
useEffect(()=>{run(async()=>{const [ex]=await Promise.all([api('templates'),refresh()]);E(ex[0])})},[])
async function published(id){L(url(id));V('已布置');M('作业已发布，可分享学生链接或点击作业标题旁二维码投屏。');try{await refresh()}catch{M('作业已发布，链接可用。列表暂未刷新，请勿重复发布。')}}
return <section className="ofbank"><header><div><small>彔彔课堂 / 教师题库</small><h2>Office 智能评分题库</h2><p>布置真实 Word 文档作业，按评分项收卷、核分。</p></div><button className="primary" onClick={()=>{reset();M('');V('建题')}}>＋ 新建题目</button></header>
<div className="tabs">{['题库','建题','已布置'].map((x,i)=><button key={x} aria-pressed={view===x} onClick={()=>{if(x==='已布置')filterSet('');V(x)}}>{['题库','创建题目','我的作业'][i]}</button>)}</div>
{notice&&<p role="status">{notice}</p>}{link&&<aside>学生作业链接 <a href={link} target="_blank" rel="noreferrer">打开学生页</a> <button onClick={()=>run(async()=>{await navigator.clipboard.writeText(link);M('链接已复制')})}>复制链接</button><input readOnly aria-label="学生链接" value={link} onFocus={e=>e.target.select()}/></aside>}
{view==='题库'&&<><h3>全部题目 · {banks.length+(banks.some(b=>b.builtin===example?.id)||!example?0:1)}</h3><div className="of-rgrid">{banks.map(r=>{const tasks=rows.filter(t=>t.office_bank_id===r.id);return <article key={r.id}><small>{r.builtin?'内置题':'题库题目'}</small><h3>{r.title}</h3>{r.builtin===example?.id&&<p><a href="/lulu-assets/nanchang-layout.html" target="_blank" rel="noreferrer">查看原稿、图片和目标效果 ↗</a></p>}{!r.gradingProfile&&!!r.review?.length&&<details><summary>程序评分待核验 {r.review.length} 项 · 启用AI评分后不再需要逐项核验</summary><ul>{r.review.map(x=><li key={x.index}>{x.index+1}. {x.label}（{x.pts} 分，{x.reason}）</li>)}</ul></details>}{!r.gradingProfile&&r.wordProgram==='word-thesis-v1'&&<p className="of-ai-status">标准评分已启用 · Word 程序逐项核分 · 提交即出分</p>}{!r.builtin&&<AiPanel key={'ai:'+r.id+':'+r.bank_revision} options={options[r.id]} change={value=>setOptions(old=>({...old,[r.id]:value}))} r={r} busy={busy} run={run} refresh={refresh} gradingModels={gradingModels}/>} {publishControls(r)} <button disabled={busy} onClick={()=>run(()=>openEdit(r))}>编辑题目</button><button disabled={busy} onClick={()=>run(()=>remove(r))}>移出题库</button><details className="of-history"><summary>已发布作业（{tasks.length}）</summary>{tasks.length?<ul>{tasks.map(t=><li key={t.id}>{t.title} · {new Date(t.created_at).toLocaleString()} <button disabled={busy} onClick={()=>run(async()=>{showTasks(r.id);H({id:t.id,...await api('bankResults',{id:t.id})});filterSet('task:'+t.id)})}>查看成绩</button></li>)}</ul>:<p>这道题尚未布置作业。</p>}</details></article>})}{example&&!banks.some(b=>b.builtin===example.id)&&<article><small>内置题</small><h3>南昌旧城区改造计划</h3><a href="/lulu-assets/nanchang-layout.html" target="_blank" rel="noreferrer">查看原稿、图片和目标效果 ↗</a><button disabled={busy} onClick={()=>run(async()=>{filterSet('');await published(await api('assign',{id:example.id}))})}>布置新作业</button></article>}</div></>}
{view==='建题'&&<form onInvalidCapture={e=>M((e.target.closest('label')?.childNodes[0]?.textContent||'输入项')+'：'+e.target.validationMessage)} onSubmit={e=>{e.preventDefault();run(async()=>{if(editing&&!editing.full){await api('bankText',{id:editing.id,revision:editing.bank_revision,title,body:brief});reset();V('题库');await refresh();M('修改已保存。');return}if(!draft?.items.length)throw Error('请先生成评分草案');let sum=draft.items.reduce((n,x)=>n+x.pts,0);if(sum!==100)throw Error('当前合计 '+sum+' 分，请调整至 100 分后保存');const guardedEdit=editing?.gradingModel===seedMini||['qwen3.8-flash','qwen3.7-plus'].includes(editing?.gradingModel);if(guardedEdit&&!window.confirm('保存时将用题目原模型对照试评两次。继续？'))return;const [source,final]=await documents();M('正在保存题目…');let saved=await api('createOffice',{bankOnly:true,includeReview:true,title,body:brief,criteria:draft.items,source,final,...(editing?.gradingProfile?{gradingProfile:editing.gradingProfile,gradingModel:editing.gradingModel||'glm-4.7-flash',confirmPaid:guardedEdit}:{}),...(editing?{id:editing.id,revision:editing.bank_revision}:{})});const message=saved.review?.length?'已保存，'+saved.review.length+' 个评分点暂不能自动核验。可调整评分项，或另选 AI 评分。':editing?'题目已更新，已布置作业保持原有版本。':'题目已保存，可从题库布置作业。'
reset();pubSet('');V('题库');M(message)
try{await refresh()}catch{M('题目已保存，列表更新失败，请刷新页面。')}})}}>{editing?.gradingProfile&&<p>本题使用 AI {profiles[editing.gradingProfile]}，保存修改时将自动重新对照试评。</p>}{editing&&<h3>编辑题目 <button type="button" onClick={()=>{reset();V('题库')}}>取消编辑</button></h3>}<label>题目名称<input required maxLength={120} value={title} onChange={e=>T(e.target.value)} placeholder="例如：会议通知排版"/></label>
{(!editing||editing.full)&&<article><small>01 / 学生领取</small><h3>原始文档</h3><p>原稿和完成版各支持 8 MB 以内的 .docx 文件。</p><input aria-label="原始文档" type="file" accept=".docx" disabled={busy} onChange={e=>{S(e.target.files[0]);M('');if(!editing)D(null)}}/>{src&&<small>{src.name}（{(src.size/1048576).toFixed(2)} MB）</small>}</article>}
<article><small>02 / 学生可见</small><h3>排版要求</h3><textarea required maxLength={8000} rows={5} value={brief} disabled={busy} onChange={e=>{Q(e.target.value)}} placeholder="分条写明需要调整的文字、位置和格式。"/></article>
{(!editing||editing.full)&&<><article><small>03 / 仅教师可见</small><h3>完成版文档</h3><p>上传排版完成的标准答案，系统依据所选项目与学生文档逐项比对。</p><input aria-label="完成版文档" type="file" accept=".docx" disabled={busy} onChange={e=>{F(e.target.files[0]);M('');D(null)}}/>{master&&<small>{master.name}（{(master.size/1048576).toFixed(2)} MB）</small>}</article><article className="of-rubric"><h3>04 / 分类评分草案</h3><button type="button" disabled={busy||!src||!master||!brief.trim()||!!draft} onClick={()=>run(generate)}>{busy?'正在处理…':'生成评分草案'}</button>{!draft&&<small role="status">{notice||(!src?'请先选择原始文档':!brief.trim()?'请填写排版要求':!master?'请选择完成版文档':'两份文档已选择，可生成评分草案。')}</small>}{draft&&<><p>保存时用完成版逐项试评。标准评分由 Word 程序逐项核分，不调用大模型。程序无法核验时会列出对应项目，教师复核需主动选择。</p><div className="of-rgrid">{draft.items.map((x,i)=><fieldset key={i}><legend>评分点 {i+1}</legend><label>分类<input required value={x.category} onChange={e=>edit(i,{category:e.target.value})}/></label><label>具体要求<input required value={x.label} onChange={e=>edit(i,{label:e.target.value})}/></label><label>分值<input type="number" min="1" max="100" value={x.pts} onChange={e=>edit(i,{pts:Number(e.target.value)})}/></label><div className="of-method" role="group" aria-label={'评分点 '+(i+1)+' 评分方式'}>{[['smart','标准评分'],['manual','教师复核']].map(([k,v])=><button type="button" key={k} aria-pressed={k==='manual'?x.mode==='manual':x.mode!=='manual'} onClick={()=>{if(k==='manual'&&x.mode!=='manual')edit(i,{mode:'manual',previousMode:x.mode});if(k==='smart'&&x.mode==='manual')edit(i,{mode:x.previousMode&&x.previousMode!=='manual'?x.previousMode:'smart'})}}>{v}</button>)}</div>{x.mode!=='manual'&&<details><summary>调整核验内容</summary>{Object.entries(modes).filter(([k])=>k!=='manual').map(([k,v])=><button type="button" key={k} aria-pressed={x.mode===k} onClick={()=>edit(i,{mode:k,previousMode:k})}>{v}</button>)}</details>}{editing?.review?.some(v=>v.index===i&&v.label===x.label)&&x.mode!=='manual'&&<small>上次试评待核验，保存后将重新检查。</small>}{x.mode==='smart'&&x.recognized!==x.label&&<small>保存时将试评此项。可展开「调整核验内容」选择段落和属性。</small>}{x.mode!=='manual'&&x.mode!=='smart'&&<label>目标文字<select required value={x.target} onChange={e=>edit(i,{target:e.target.value})}><option value="">选择完成版中的段落</option>{draft.targets.map(p=><option key={p.text}>{p.text}</option>)}</select>标准值：{draft.targets.find(p=>p.text===x.target)?.values[x.mode]||'未选择'}</label>}<button type="button" onClick={()=>D({...draft,items:draft.items.filter((_,j)=>j!==i)})}>删除此项</button></fieldset>)}</div><button type="button" onClick={()=>D({...draft,items:[...draft.items,{category:'其他',label:'',target:'',mode:'smart',pts:1}]})}>＋ 新增评分点</button><p>标准评分 {draft.items.filter(x=>x.mode!=='manual').reduce((n,x)=>n+x.pts,0)} 分 · 教师复核 {draft.items.filter(x=>x.mode==='manual').reduce((n,x)=>n+x.pts,0)} 分。合计 {draft.items.reduce((n,x)=>n+x.pts,0)} / 100 分</p>{draft.items.length>0&&draft.items.every(x=>x.mode==='manual')&&<label><input type="checkbox" required/>确认全部由教师评分，提交后不会立即产生成绩。</label>}</>}</article></>}<button className="primary" disabled={busy||((!editing||editing.full)&&!draft?.items.length)}>{busy?'正在处理…':editing?'保存修改':'保存到题库'}</button>{notice&&(draft||(editing&&!editing.full))&&<p className="of-publish-note" role="status">{notice}</p>}</form>}
{view==='已布置'&&<><p>{visibleTasks.length} 份作业 · 按发布时间排列</p>{filter&&<button onClick={()=>filterSet('')}>查看全部作业</button>}{visibleTasks.map(r=><article key={r.id}><div className="of-assignment-head"><div><small>{new Date(r.created_at).toLocaleString()}</small><h3>{r.title}</h3></div>{!r.bank_deleted_at&&<AssignmentQR id={r.id} title={r.title}/>}</div>{restoreControls(r)}{r.bank_deleted_at?<small>已从题库删除 · 历史作业</small>:<button onClick={()=>L(url(r.id))}>学生链接</button>}<button disabled={busy} onClick={()=>run(async()=>sub?.id===r.id?H(null):H({id:r.id,...await api('bankResults',{id:r.id})}))}>{sub?.id===r.id?'收起成绩':'查看答卷'}</button><button disabled={busy} onClick={()=>run(async()=>download(await api('master',{id:r.id})))}>查看上传的完成版</button>{sub?.id===r.id&&<AnswerDesk key={r.id} task={r} gradeBatch={async edits=>{
 B(true);M('')
 try{
   const {count}=await api('batchManualReview',{id:r.id,edits})
   try{H({id:r.id,...await api('bankResults',{id:r.id})})}
   catch{H(null);M('已保存 '+count+' 人的成绩，请重新打开答卷查看。')}
 }finally{B(false)}
}} cats={sub.categories} rows={sub.rows} busy={busy} choices={sub.choices} original={sub.model} lock={B} refresh={async()=>H({id:r.id,...await api('bankResults',{id:r.id})})} save={data=>run(async()=>{await api('manualReview',data);H({id:r.id,...await api('bankResults',{id:r.id})});M('教师评分已保存。')})} downloadWork={id=>run(async()=>download({name:'答卷.docx',file:await api('download',{id})}))}/>} </article>)}</>}</section>}
