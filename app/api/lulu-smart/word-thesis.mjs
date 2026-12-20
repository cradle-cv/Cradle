import {thesisEvidence} from './thesis.mjs'

// Match the actual requirements, independent of order and point allocation.
// Changed requirements must go through preflight instead of inheriting old thresholds.
const labels=[
 "A4纸，上边距3厘米，下边距3厘米；左边距3厘米，右边距2厘米；页眉边距为2厘米，页脚边距各1.8厘米；左侧装订。",
 "标题为“基于Struts框架的BBS论坛”；作者“自己的学号+姓名”；单位“所在班级”。",
 "标题1（章名，红色文字） 黑体\t小二号\t多倍行距1.2，段前、段后各1行，段前分页\t居中对齐",
 "标题2（节名，蓝色文字）华文新魏\t小二号\t多倍行距1.2，段前、段后各0.5行\t左对齐",
 "标题3（小节名，绿色文字）\t黑体\t小三号\t1.5倍行距，段前、段后各8磅\t左对齐",
 "论文正文   宋体\t小四号\t多倍行距1.2，首行缩进2字符\t两端对齐",
 "图、表标题  宋体\t五号\t多倍行距1.2，段前0.5行\t居中对齐",
 "生成毕业论文目录，要求：目录中含有“标题1”、“标题2”。其中“目录”文本格式为“居中、小二、黑体”。",
 "封面、目录、正文分别单独在一页上",
 "给毕业论文添加页眉和页脚，封面和目录没有页眉，从论文正文开始设置页眉，其中奇数页的页眉为论文名称在左侧，章名在右侧；偶数页的页眉为章名在左侧，论文名称在右侧。",
 "页脚处添加页码，其中封面没有页码，目录部分的页码格式为“I、II、III、…”，对齐方式为右对齐，正文部分的页码格式为“1、2、3、…”，页脚左侧为论文作者，右侧为页码。",
 "第1行字体为“华文行楷”、字号“小初”；第2行字体为“楷体”、字号“一号”、字符间距加宽5磅；第1、2行及最后一行（日期）均为居中对齐；3至7行字体为“黑体”、字号为“小二”、字形为“加粗”，段落行距为“多倍2.5”，其中的下画线为粗线。"
]
const norm=v=>v.normalize('NFKC').replace(/\s/g,'')
const keys=labels.map(norm)
const roles=['h1','h2','h3','body','caption']
const close=(v,n)=>v!=null&&Math.abs(v-n)<=.03
const round=n=>Math.round(n*10)/10
function groupMatches(reference,rows){
 const map=new Map()
 for(const p of rows){
  if(p.role==='toc')continue
  if(!map.has(p.key))map.set(p.key,[])
  map.get(p.key).push(p)
 }
 const groups=Object.fromEntries(roles.map(k=>[k,[]]))
 for(const ref of reference){
  if(!roles.includes(ref.role))continue
  let list=map.get(ref.key)||[]
  // Minor edits to the template's wording should not count as missing formatting.
  if(!list.length&&ref.role==='body'&&ref.key.length>=40){
   const similar=rows.filter(p=>p.key.slice(0,16)===ref.key.slice(0,16)&&
    Math.abs(p.key.length-ref.key.length)<=Math.ceil(ref.key.length*.05)&&map.get(p.key)?.includes(p))
   if(similar.length===1)list=map.get(similar[0].key)
  }
  const at=list.findIndex(p=>p.role===ref.role)
  const p=list.splice(at<0?0:at,1)[0]
  groups[ref.role].push(p)
 }
 return groups
}
function checkList(){
 const checks=[]
 const add=(where,expected,actual,ok)=>checks.push({where,expected:String(expected),actual:String(actual??'未检测到'),ok:!!ok})
 const test=(where,expected,ok)=>add(where,expected,ok?'符合':'未达到',ok)
 const count=(where,expected,list,fn)=>{
  const hits=list.filter(p=>p&&fn(p)).length
  const item={where,expected,actual:hits+' / '+list.length+' 段符合',ok:list.length>0&&hits===list.length,ratio:list.length?hits/list.length:0}
  checks.push(item)
 }
 return {add,test,count,checks}
}
function styleChecks(k,list){
 const {checks,count}=checkList()
 const i=roles.indexOf(k),font=['黑体','华文新魏','黑体','宋体','宋体'][i],size=[18,18,15,12,10.5][i]
 const align=['center','left','left','both','center'][i],line=i===2?'1.5 倍':'1.2 倍'
 count('应用样式',['标题 1','标题 2','标题 3','论文正文','图表题'][i],list,p=>p.role===k)
 count('字体',font,list,p=>p.font===font)
 count('字号',size+' 磅',list,p=>p.size===size)
 count('行距',line,list,p=>p.line===line)
 count('对齐',['居中','左对齐','左对齐','两端对齐','居中'][i],list,p=>p.align===align)
 if(i<3){
  const gap=['1行','0.5行','8磅'][i]
  count('段前',gap,list,p=>p.before===gap)
  count('段后',gap,list,p=>p.after===gap)
  if(i===0)count('分页','段前分页',list,p=>p.breakBefore)
 }
 if(i===3)count('首行缩进','2 字符',list,p=>p.indent==='2 字符'||p.indent==='24 磅')
 // The brief says before; the supplied reference has after instead.
 if(i===4)count('间距','段前 0.5 行或与完成版一致的段后 0.5 行',list,p=>p.before==='0.5行'||p.after==='0.5行')
 return checks
}
function rules(v,rows,groups){
 const out=labels.map(checkList)
 const s=v.分节,cover=s[0],tocTitle=rows.find(p=>p.key==='目录'),first=groups.h1[0]
 const toc=s[tocTitle?.section],body=s[first?.section]
 const every=fn=>s.length>0&&s.every(fn)
 const page=out[0]
 page.test('纸张','A4',every(x=>close(x.纸张厘米[0],21)&&close(x.纸张厘米[1],29.7)))
 ;[3,2,3,3,2,1.8].forEach((target,i)=>page.test(['上边距','右边距','下边距','左边距','页眉距离','页脚距离'][i],target+' 厘米',every(x=>close(x.边距上右下左眉脚装订厘米[i],target))))
 page.test('装订','左侧',every(x=>!x.右装订))
 out[1].test('文档标题','基于Struts框架的BBS论坛',norm(rows.title)==='基于Struts框架的BBS论坛')
 out[1].test('作者','含学号和姓名',v.文档属性.作者含学号和文字)
 out[1].test('单位','填写班级',v.文档属性.单位已填)
 roles.forEach((k,i)=>{out[i+2].checks=styleChecks(k,groups[k])})
 const entries=rows.filter(p=>p.role==='toc')
 out[7].test('自动目录','包含 TOC 域',v.目录域!=='无')
 for(const n of [1,2]){
  const targets=groups['h'+n]
  out[7].test('目录内容','收录标题 '+n,v.目录域!=='无'&&targets.length>0&&targets.every(p=>p&&entries.some(e=>e.key.replace(/^第一章/,'第1章').includes(p.key.replace(/^第一章/,'第1章')))))
 }
 out[7].test('目录标题','黑体小二号居中',tocTitle?.font==='黑体'&&tocTitle.size===18&&tocTitle.align==='center')
 const split1=tocTitle?.separate&&tocTitle.i>0,split2=first?.separate&&first.i>tocTitle?.i
 out[8].test('封面与目录','目录另起一页',split1)
 out[8].test('目录与正文','正文另起一页',split2)
 const right=a=>a?.[1]==='right'||/right|制表位/.test(a?.[2]||'')
 const layout=(a,seq)=>a?.[0]===seq&&right(a)
 const emptyHeader=x=>x&&['default','even','first'].every(k=>!x['header_'+k]||x['header_'+k][0]==='空')
 out[9].test('前置页','封面与目录无页眉，正文单独设置',toc&&body&&toc!==body&&emptyHeader(cover)&&emptyHeader(toc))
 out[9].test('奇偶页','启用奇偶页不同',v.奇偶页不同)
 out[9].test('正文奇数页','左论文题名，右章名',layout(body?.header_default,'TITLE→STYLEREF'))
 out[9].test('正文偶数页','左章名，右论文题名',v.奇偶页不同&&layout(body?.header_even,'STYLEREF→TITLE'))
 const tocFoot=toc?.footer_default,mainFoot=body?.footer_default
 out[10].test('封面','无页码，目录独立编号',toc&&toc!==cover&&['default','even','first'].every(k=>!cover?.['footer_'+k]?.[0]?.includes('PAGE')))
 out[10].test('目录页码','大写罗马数字，从 I 开始',tocFoot?.[0]==='PAGE'&&toc.页码[0]==='upperRoman'&&toc.页码[1]==='1')
 out[10].test('目录对齐','页码在右侧',tocFoot?.[0]==='PAGE'&&right(tocFoot))
 out[10].test('正文页码','阿拉伯数字，从 1 开始',mainFoot?.[0]?.includes('PAGE')&&body.页码[0]==='decimal'&&body.页码[1]==='1')
 out[10].test('正文页脚','左作者，右页码',layout(mainFoot,'AUTHOR→PAGE'))
 const a=rows[0],b=rows[1],front=rows.slice(2,rows.indexOf(tocTitle)),date=front.find(p=>/年.{0,5}月/.test(p.key))
 const c=out[11]
 c.test('首行','华文行楷小初',a?.font==='华文行楷'&&a.size===36)
 c.test('第二行','楷体一号',b?.font?.startsWith('楷体')&&b.size===26)
 c.test('第二行字距','加宽 5 磅',b?.tracking===5)
 c.test('首行、第二行与日期','居中',[a,b,date].every(p=>p?.align==='center'))
 // Word text boxes include a wrapper and a legacy fallback. Count distinct displayed lines.
 const lines=[...new Map(front.filter(p=>p!==date).map(p=>[p.key,p])).values()]
 c.test('封面信息','黑体小二加粗',lines.length>=4&&lines.every(p=>p.font==='黑体'&&p.size===18&&p.bold))
 c.test('封面行距','2.5 倍',lines.length>=4&&lines.every(p=>p.line==='2.5 倍'))
 c.test('封面下划线','粗线',lines.length>=4&&lines.every(p=>p.underline==='thick'))
 return out.map(x=>x.checks)
}
export function supportsWordThesis(answer){
 if(!answer.masterDoc?.file||answer.criteria?.length!==keys.length)return null
 const ids=answer.criteria.map(c=>keys.indexOf(norm(c.label)))
 if(ids.includes(-1)||new Set(ids).size!==keys.length||answer.criteria.some(c=>!['smart','manual','docEvidence'].includes(c.mode)))return null
 return ids
}
export function gradeWordThesis(answer,file){
 const ids=supportsWordThesis(answer)
 if(!ids)return null
 const rows=[],ref=[]
 thesisEvidence(answer.masterDoc,answer,ref)
 const v=thesisEvidence({file},answer,rows)
 const checks=rules(v,rows,groupMatches(ref,rows))
 let score=0,pending=0
 const details=answer.criteria.map((c,i)=>{
  const manual=c.mode==='manual',items=manual?[]:checks[ids[i]]
  const matched=manual?0:round(c.pts*items.reduce((n,x)=>n+(x.ratio??Number(x.ok)),0)/items.length)
  score+=matched
  if(manual)pending+=c.pts
  return {key:String(i),label:c.category+' · '+c.label,unit:'分',matched,total:c.pts,pending:manual,smartPending:false,checks:items}
 })
 return {engine:'word-thesis-v1',score:round(score),pending,details}
}
