import {part} from '../xiaoxin-studio/grade.mjs'
import {inspect} from '../xiaoxin-studio/operations.mjs'

export function isThesis(answer){
 const s=[answer.gradingRequirements,...answer.criteria.map(c=>c.category+c.label)].join(' ')
 return /论文/.test(s)&&/目录/.test(s)&&/页眉/.test(s)&&/页码/.test(s)
}
const nodes=(s,n)=>s.match(new RegExp('<'+n+'(?=[\\s>])[^>]*>[\\s\\S]*?</'+n+'>','g'))||[]
const attrs=s=>Object.fromEntries([...s.matchAll(/(?:\s)(?:w:|r:)?([\w.-]+)="([^"]*)"/g)].map(m=>[m[1],m[2]]))
const tags=(s,n)=>(s.match(new RegExp('<'+n+'(?=[\\s/>])[^>]*>','g'))||[]).map(attrs)
const attr=(s,n)=>tags(s,'w:'+n)[0]||{}
const on=(s,n)=>tags(s,'w:'+n).some(a=>!['0','false','off'].includes(a.val))
const fields=s=>[...s.matchAll(/<w:instrText\b[^>]*>([^<]*)<\/w:instrText>|<w:fldSimple\b[^>]*\bw:instr="([^"]*)"/g)].map(m=>(m[1]||m[2]||'').trim().replaceAll('&quot;','"'))
const prop=(s,n)=>(nodes(s,n)[0]||'').replace(/<[^>]+>/g,'').trim()
const cm=x=>x==null?null:Math.round(Number(x)*100/567)/100

function sections(buf,xml){
 const paths=new Map(tags(part(buf,'word/_rels/document.xml.rels'),'Relationship').map(a=>[a.Id,a.Target]))
 const inherited={},cache=new Map()
 function layout(id){
  const path=(paths.get(id)||'').replace(/^\/?word\//,'')
  if(!/^(header|footer)[\w.-]*\.xml$/i.test(path))return '未知'
  if(cache.has(path))return cache.get(path)
  const s=part(buf,'word/'+path)
  const seq=fields(s).map(v=>v.match(/^(TITLE|STYLEREF|PAGE|AUTHOR|NUMPAGES|SECTIONPAGES)\b/i)?.[0]||'其他域').slice(0,8)
  const out=[seq.join('→')||(tags(s,'w:t').length?'静态文字':'空'),attr(s,'jc').val||'默认',tags(s,'w:ptab').map(t=>t.alignment).join(',')|| (on(s,'tab')?'制表位':'')]
  cache.set(path,out)
  return out
 }
 const all=nodes(xml,'w:sectPr')
 if(all.length>30)throw Error('分节过多，请检查论文分节')
 return all.map(s=>{
  const z=attr(s,'pgSz'),m=attr(s,'pgMar'),p=attr(s,'pgNumType')
  for(const type of ['header','footer'])for(const ref of tags(s,'w:'+type+'Reference')){
   inherited[type+'_'+ref.type]=layout(ref.id)
  }
  return {type:attr(s,'type').val||'nextPage',纸张厘米:[cm(z.w),cm(z.h)],边距上右下左眉脚装订厘米:[m.top,m.right,m.bottom,m.left,m.header,m.footer,m.gutter].map(cm),
    右装订:on(s,'rtlGutter'),首页不同:on(s,'titlePg'),页码:[p.fmt||'decimal',p.start||'续前节'],...inherited}
 })
}
function stylesUsed(buf,xml,rows){
 const st=part(buf,'word/styles.xml'),styles=new Map()
 let normal='Normal'
 for(const s of nodes(st,'w:style')){
  const a=attr(s,'style')
  if(a.type==='paragraph'&&a.default==='1')normal=a.styleId
  styles.set(a.styleId,s)
 }
 const {ps}=inspect(buf),raw=nodes(xml,'w:p'),groups=new Map()
 let visible=0
 for(const p of ps){
  if(!p.t.trim())continue
  const x=raw[p.i]||'',pr=nodes(x,'w:pPr')[0]||'',id=attr(pr,'pStyle').val||normal
  const layers=[pr],seen=new Set()
  for(let k=id;styles.has(k)&&!seen.has(k)&&seen.size<24;k=attr(styles.get(k),'basedOn').val){
   seen.add(k);layers.push(nodes(styles.get(k),'w:pPr')[0]||'')
  }
  const style=attr(styles.get(id)||'','name').val||''
  const known=style.match(/^(?:heading\s*[1-9]|标题\s*[1-9]|toc\s*[1-9]|目录\s*[1-9]|正文|normal|论文正文|图表题|题注|caption)$/i)?.[0]
  let group=known||'其他样式'
  if(visible<2)group='首行'+(visible+1)
  else if(/^目\s*录$/.test(p.t.trim()))group='目录标题'
  else if(visible<18&&/年.{0,5}月/.test(p.t))group='前部日期'
  else if(visible<15&&!known?.match(/heading|标题|toc|目录/i))group='前部信息行'
  visible++
  const sp=Object.assign({},...layers.slice().reverse().map(s=>attr(s,'spacing')))
  const gap=k=>Number(sp[k+'Lines'])?Number(sp[k+'Lines'])/100+'行':Number(sp[k]||0)/20+'磅'
  const page=layers.find(s=>tags(s,'w:pageBreakBefore').length)
  const r=p.runs.reduce((a,b)=>a.t.length>=b.t.length?a:b)
  const fmt=JSON.stringify([r.family.slice(0,24),r.size,r.bold,r.color.slice(0,10),p.align,p.line,p.indent,gap('before'),gap('after'),!!page&&on(page,'pageBreakBefore'),
    Number(tags(x,'w:spacing').find(a=>a.val)?.val||0)/20,tags(x,'w:u').find(a=>a.val&&a.val!=='none')?.val||'无'])
  if(rows){
   const clean=style.replace(/\s/g,'').replaceAll('論','论').replaceAll('標','标').replaceAll('題','题').replaceAll('圖','图')
   const heading=clean.match(/^(?:heading|标题)([1-3])$/i)?.[1]
   const role=heading?'h'+heading:/^(论文正文|正文样式)$/.test(clean)?'body':/^(图、?表标?题|题注|caption)$/i.test(clean)?'caption':/^toc[1-9]$|^目录[1-9]$/i.test(clean)?'toc':'other'
   const sec=nodes(x,'w:sectPr')[0]
   const line=JSON.parse(fmt)
   rows.push({key:p.t.normalize('NFKC').replace(/\s/g,''),role,font:r.family,size:r.size,bold:r.bold,color:r.color,align:p.align,line:p.line,indent:p.indent,before:gap('before'),after:gap('after'),breakBefore:line[9],tracking:line[10],underline:line[11],
    breakHere:tags(x,'w:br').some(a=>a.type==='page'),endSection:!!sec&&attr(sec,'type').val!=='continuous',i:p.i})
  }
  if(!groups.has(group))groups.set(group,new Map())
  const counts=groups.get(group)
  counts.set(fmt,(counts.get(fmt)||0)+1)
 }
 if(!visible)throw Error('未发现论文正文')
 return [...groups].map(([key,m])=>{
  const [[fmt,n]]=[...m].sort((a,b)=>b[1]-a[1])
  return [key,[...m.values()].reduce((a,b)=>a+b,0),n,...JSON.parse(fmt)]
 })
}
export function thesisEvidence(doc,answer,rows){
 const buf=Buffer.from(doc.file,'base64'),xml=part(buf,'word/document.xml').replace(/<mc:Fallback\b[^>]*>[\s\S]*?<\/mc:Fallback>/g,'')
 if(!xml.includes('<w:document'))throw Error('无法读取论文')
 const core=part(buf,'docProps/core.xml'),app=part(buf,'docProps/app.xml'),settings=part(buf,'word/settings.xml')
 const title=prop(core,'dc:title'),author=prop(core,'dc:creator')
 const toc=fields(xml).find(f=>/^TOC\b/i.test(f))
 const summary=stylesUsed(buf,part(buf,'word/document.xml'),rows)
 if(rows){
  const all=nodes(part(buf,'word/document.xml'),'w:p')
  let last=-1,section=0
  for(const p of rows){
   const prior=all.slice(last+1,p.i).join('')
   const boundaries=nodes(prior,'w:sectPr')
   section+=boundaries.length
   p.section=section
   p.separate=p.breakBefore||p.breakHere||tags(prior,'w:br').some(a=>a.type==='page')||boundaries.some(s=>attr(s,'type').val!=='continuous')
   last=p.i-1
  }
  rows.title=title
 }
 const target=[answer.gradingRequirements,...answer.criteria.map(c=>c.label)].join(' ')
 return {文档属性:{标题已填:!!title,标题出现在要求中:!!title&&target.includes(title),作者已填:!!author,作者含学号和文字:/\d{4,}/.test(author)&&/[\p{L}]/u.test(author),单位已填:!!prop(app,'Company')},
  目录域:toc?(toc.match(/\\o\s*"(\d-\d)"/)?.[1]||'有'):'无',奇偶页不同:on(settings,'evenAndOddHeaders'),
  分节:sections(buf,xml),显式分页:tags(xml,'w:br').filter(a=>a.type==='page').length,
  样式:summary}
}
