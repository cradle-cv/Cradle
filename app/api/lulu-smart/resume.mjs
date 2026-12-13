// Structural checks for the single-column Word resume. Only recognized rubric
// items participate. Never compare personal text or document bytes to the sample.
import { part } from '../xiaoxin-studio/grade.mjs'

const headings = ['教育背景', '实践经历', '专业技能', '自我评价']
const tidy = s => String(s ?? '').normalize('NFKC').replace(/[\s\u200B\uFEFF]+/gu, '').toLowerCase()
const labels = new Map([
  ['页边距上 1.4、下 1.2、左右各 1.8 厘米', 'margins'],
  ['正文为微软雅黑 10.5 磅，1.25 倍行距，段后 3 磅', 'body'],
  ['姓名 26 磅加粗深蓝，同一行列出具体岗位，12 磅青绿且不加粗', 'intro'],
  ['联系方式齐全，分隔符和字号、颜色符合要求，下方为深蓝色 2.25 磅段落下边框', 'contact'],
  ['“教育背景”标题12 磅', 'h0size'],
  ['“教育背景”标题加粗', 'h0bold'],
  ['“教育背景”标题深蓝色（16324F）', 'h0color'],
  ['“实践经历”标题12 磅', 'h1size'],
  ['“实践经历”标题加粗', 'h1bold'],
  ['“实践经历”标题深蓝色（16324F）', 'h1color'],
  ['“专业技能”标题12 磅', 'h2size'],
  ['“专业技能”标题加粗', 'h2bold'],
  ['“专业技能”标题深蓝色（16324F）', 'h2color'],
  ['“自我评价”标题12 磅', 'h3size'],
  ['“自我评价”标题加粗', 'h3bold'],
  ['“自我评价”标题深蓝色（16324F）', 'h3color'],
  ['四个标题顺序正确，段前 12 磅、段后 5 磅，均设置青绿色 1.5 磅段落下边框', 'sections'],
  ['学校、专业、时间和课程信息完整，学校专业及经历名称深蓝加粗，日期为 9.5 磅灰色且不加粗', 'education'],
  ['学校和两段经历均使用 17.4 厘米右对齐制表位及 Tab 键，三处日期右端对齐', 'tabs'],
  ['两段经历分别写明行动与成果，每段至少含一项数字信息', 'jobs'],
  ['条目以圆点起行，左缩进 0.4 厘米，条目之间无多余空行', 'bullets'],
  ['分别说明 Word、Excel、PowerPoint 的具体技能及用途', 'skills'],
  ['用两三句话写出具体做事习惯与实习目标', 'evaluation'],
  ['单栏一页，不用表格、文本框排版，字号不低于 9 磅，文字与日期核对无误', 'page'],
  ['上传的 Word 文档按“姓名-简历.docx”命名', 'filename']
].map(([k,v]) => [tidy(k),v]))

const tag = (s,n) => String(s || '').match(new RegExp('<w:'+n+'(?=[\\s/>])[^>]*>'))?.[0] || ''
const attr = (s,k='val') => s?.match(new RegExp('\\bw:'+k+'="([^"]*)"'))?.[1]
const near = (a,b,tol=3) => Math.abs(Number(a)-b)<=tol
const twips = cm => cm * 1440 / 2.54
const blue = r => tidy(r.color)==='16324f'
const teal = r => tidy(r.color)==='0e7a6b'
function gray(r){
  if(!/^[0-9a-f]{6}$/i.test(r.color))return false
  const rgb=r.color.match(/../g).map(n=>parseInt(n,16))
  return Math.max(...rgb)-Math.min(...rgb)<=45 && Math.min(...rgb)>35 && Math.max(...rgb)<235
}
const every = (items,fn) => items.length>0 && items.every(fn)
const date = /(?:19|20)\d{2}(?:(?:年|[.\-/])(?:0?[1-9]|1[012])月?)?/
const cleanText = t=>t.replace(/[\s\u200b\ufeff]/g,'')
const paragraph = /<w:p(?=[\s>])[^>]*>[\s\S]*?<\/w:p>/g

function readParagraphs(buf,xml,ps){
  const styles=part(buf,'word/styles.xml')
  const definitions = new Map()
  let normal='Normal'
  for(const [s] of styles.matchAll(/<w:style(?=[\s>])[^>]*>[\s\S]*?<\/w:style>/g)){
    const id=attr(s,'styleId')
    definitions.set(id,s)
    if(attr(s,'type')==='paragraph' && attr(s,'default')==='1')normal=id
  }
  const props=s=>s?.match(/<w:pPr(?=[\s>])[^>]*>[\s\S]*?<\/w:pPr>/)?.[0] || ''
  const defaults=props(styles.match(/<w:docDefaults\b[^>]*>[\s\S]*?<\/w:docDefaults>/)?.[0])
  const raws=xml.match(paragraph)||[]
  return ps.map(p=>{
    const raw=raws[p.i]||'', layers=[props(raw)]
    let id=attr(tag(layers[0],'pStyle'))||normal
    const seen=new Set()
    while(definitions.has(id)&&!seen.has(id)&&seen.size<32){
      seen.add(id)
      const s=definitions.get(id)
      layers.push(props(s))
      id=attr(tag(s,'basedOn'))
    }
    layers.push(defaults)
    const value=(n,k)=>layers.map(l=>attr(tag(l,n),k)).find(v=>v!==undefined)
    const bottom=layers.map(l=>tag(l,'bottom')).find(Boolean)
    const border=(width,color)=>attr(bottom)==='single' && near(attr(bottom,'sz'),width,0) && tidy(attr(bottom,'color'))===color
    const tabs=layers.find(l=>tag(l,'tabs'))||''
    const stops=[...tabs.matchAll(/<w:tab(?=[\s/>])[^>]*>/g)].map(m=>m[0])
    const right=stops.some(s=>attr(s)==='right' && near(attr(s,'pos'),twips(17.4),12))
    const inline=raw.replace(/<w:pPr\b[^>]*>[\s\S]*?<\/w:pPr>/g,'')
    const pieces=inline.split(/<w:tab(?=[\s/>])[^>]*>/)
    const beforeDate=pieces.length===2 && /<w:t[\s>]/.test(pieces[0]) && date.test(pieces[1].replace(/<[^>]+>/g,''))
    const bullet=/^[•●·▪◦]/.test(p.t.trim()) || (value('numId') && value('numId')!=='0')
    return {...p,raw,txt:tidy(p.t),value,border,right,beforeDate,bullet,
      indentOk:near(value('ind','left')??value('ind','start'),twips(.4),10)}
  })
}

export function resumeChecks(criteria,buf,xml,ps,fileName,preflight){
  if(!criteria.some(x=>x.mode==='smart'))return null
  const ids=criteria.map(x=>labels.get(tidy(x.label)))
  if(new Set(ids.filter(Boolean)).size<3)return null
  const rows=readParagraphs(buf,xml,ps), visible=rows.filter(p=>p.txt)
  const hs=headings.map(h=>visible.filter(p=>p.txt===h))
  const titles=hs.map(set=>set[0])
  const section=i=>{
    const start=titles[i]?.i
    return start==null?[]:visible.filter(p=>p.i>start && p.i<Math.min(Infinity,...titles.filter(t=>t&&t.i>start).map(t=>t.i)) && !headings.includes(p.txt))
  }
  const [edu,exp,skill,self]=headings.map((_,i)=>section(i))
  const checks={}
  const add=(key,where,expected,ok,observed)=>{
    checks[key]??=[]
    checks[key].push({where,expected,actual:String(observed??(ok?'符合':'未检出符合要求的内容')),ok:!!ok})
  }
  const sections=xml.match(/<w:sectPr(?=[\s>])[^>]*>[\s\S]*?<\/w:sectPr>/g)||[]
  for(const [k,label,cm] of [['top','上',1.4],['bottom','下',1.2],['left','左',1.8],['right','右',1.8]]){
    const vals=sections.map(s=>attr(tag(s,'pgMar'),k))
    add('margins',label+'页边距',cm+' 厘米',every(vals,v=>near(v,twips(cm),10)),
      vals.length?vals.map(v=>v==null?'未设置':Number((v/twips(1)).toFixed(2))+' 厘米').join('、'):'缺少页面设置')
  }
  const school=edu[0]
  const jobs=exp.filter(p=>!p.bullet && (date.test(p.txt)||p.beforeDate))
  const jobText=exp.filter(p=>!jobs.includes(p))
  const body=[...edu.slice(1),...jobText,...skill,...self]
  const checkRows=(key,where,expected,rows,ok)=>{
    const n=rows.filter(ok).length
    add(key,where,expected,rows.length && n===rows.length,n+' / '+rows.length+' 段符合')
  }
  checkRows('body','正文字体','微软雅黑',body,p=>every(p.runs,r=>/^(微软雅黑|microsoftyahei)$/i.test(tidy(r.family))))
  checkRows('body','正文字号','10.5 磅',body,p=>every(p.runs,r=>r.size===10.5))
  checkRows('body','正文行距','1.25 倍',body,p=>p.line==='1.25 倍')
  // The supplied example uses 1–2 pt overrides on list rows; check regular prose.
  checkRows('body','正文段后','3 磅',self.length?self:body,p=>near(p.value('spacing','after'),60,1))
  const intro=visible[0], runs=intro?.runs||[]
  const split=runs.findIndex((r,i)=>i>0 && (r.size!==runs[0].size || r.bold!==runs[0].bold || tidy(r.color)!==tidy(runs[0].color)))
  const person=split>0?runs.slice(0,split):runs,role=split>0?runs.slice(split):[]
  const join=rr=>rr.map(r=>r.t).join('').trim()
  const name=cleanText(join(person))
  add('intro','姓名','26 磅、深蓝色、加粗',!headings.includes(name)&&every(person,r=>r.size===26&&blue(r)&&r.bold))
  add('intro','求职意向','同一行的具体岗位',tidy(join(role)).length>=2 && !/不限|求职意向[:：]?$/.test(join(role)))
  add('intro','岗位格式','12 磅、青绿色、不加粗',every(role,r=>r.size===12&&teal(r)&&!r.bold))
  const contact=visible[1],fields=(contact?.txt||'').split('|')
  add('contact','联系方式','电话、邮箱、城市，用 | 分隔',fields.length===3&&fields.some(v=>/[\d*×x-]{6}/i.test(v))&&fields.some(v=>/.+@.+/.test(v))&&fields.every(Boolean))
  add('contact','联系信息格式','9.5 磅、灰色',every(contact?.runs||[],r=>r.size===9.5&&gray(r)))
  add('contact','顶部横线','深蓝色 2.25 磅段落下边框',contact && [contact,rows[contact.i+1]].some(p=>p && (p===contact||!p.txt) && p.border(18,'16324f')))
  add('sections','栏目顺序',headings.join('、'),hs.every((arr,i)=>arr.length===1&&(!i||arr[0].i>titles[i-1].i)))
  headings.forEach((h,i)=>{
    const p=titles[i], rr=hs[i].flatMap(h=>h.runs)
    const verify=(key,title,fn)=>add('h'+i+key,h,title,every(rr,fn),!p?'未找到标题':every(rr,fn)?'符合':'请检查整行格式')
    verify('size','12 磅',r=>r.size===12)
    verify('bold','加粗',r=>r.bold)
    verify('color','深蓝色 16324F',blue)
    add('sections',h+'间距','段前 12 磅、段后 5 磅',p&&near(p.value('spacing','before'),240,1)&&near(p.value('spacing','after'),100,1))
    add('sections',h+'下边框','青绿色 1.5 磅实线',p?.border(12,'0e7a6b'))
  })
  add('education','教育信息','学校、专业及就读时间',school && date.test(school.txt) && school.txt.split(date)[0].length>=5)
  add('education','课程','列出主修课程',edu.slice(1).some(p=>/课程|主修|修读/.test(p.txt)&&p.txt.length>5))
  const dates=[school,jobs[0],jobs[1]]
  for(const [i,p] of dates.entries()){
    const where=['教育背景','第一段经历','第二段经历'][i]
    let index=-1
    if(p){
      const start=p.txt.search(date)
      if(start>=0){
        let n=0
        index=p.runs.findIndex(r=>{n+=tidy(r.t).length;return n>start})
      }
    }
    add('education',where+'名称','深蓝色、加粗',index>0&&every(p.runs.slice(0,index),r=>r.bold&&blue(r)))
    add('education',where+'日期','9.5 磅、灰色、不加粗',index>0&&every(p.runs.slice(index),r=>r.size===9.5&&!r.bold&&gray(r)))
    add('tabs',where,'在 17.4 厘米右对齐制表位使用一次 Tab 后输入日期',p?.right&&p?.beforeDate,
      !p?'未找到该行':!p.beforeDate?'缺少日期前的单个 Tab':!p.right?'请检查制表位位置及右对齐设置':'已使用右对齐制表位和 Tab')
  }
  for(const i of [0,1]){
    const lines=jobText.filter(p=>p.i>jobs[i]?.i && p.i<(jobs[i+1]?.i??Infinity))
    const where=i?'第二段实践':'第一段实践'
    add('jobs',where,'有经历名称及具体工作描述',lines.some(p=>p.txt.length>=8))
    add('jobs',where,'工作描述包含数字，日期不计',lines.some(p=>/\d/.test(p.txt.replace(/(?:19|20)\d{2}[年.\-/]\d{1,2}月?/g,''))))
  }
  const items=[...jobText,...skill]
  checkRows('bullets','条目','以圆点或列表起行',items,p=>p.bullet)
  checkRows('bullets','左缩进','0.4 厘米',items,p=>p.indentOk)
  add('bullets','条目间距','无多余空行',items.length&&[jobText,skill].every(list=>list.every((p,i)=>!i||!rows.slice(list[i-1].i+1,p.i).some(r=>!r.txt))))
  for(const [label,re] of [['Word',/word/],['Excel',/excel/],['PowerPoint',/powerpoint|ppt/]]){
    add('skills',label,'写出具体技能和用途',skill.some(p=>re.test(p.txt)&&p.txt.replace(re,'').replace(/[•:，,。、]/g,'').length>=6))
  }
  const bio=self.map(p=>p.t).join('。')
  const sentences=bio.split(/[。！？!?；;]+/).filter(s=>s.trim()).length
  add('evaluation','自我评价','两至三句',sentences===2||sentences===3,sentences+' 句')
  add('evaluation','习惯和目标','具体描述做事习惯和求职方向',tidy(bio).length>=15&&/希望|计划|期望|实习|目标|想要|打算|致力|未来|岗位|愿|争取|从事|方向|期待|工作中/.test(bio))
  const count=Number(part(buf,'docProps/app.xml').match(/<Pages>(\d+)<\/Pages>/)?.[1])
  const breaks=/<w:br\b[^>]*w:type="page"|<w:lastRenderedPageBreak\b|<w:pageBreakBefore\b(?![^>]*w:val="(?:0|false|off)")/.test(xml)
  add('page','页数','一页，按 Word 保存的页数和分页标记核验',!breaks&&count<=1,breaks?'检测到分页标记':count?count+' 页':'没有页数记录，未发现分页标记')
  add('page','版式','单栏，不用表格、文本框',!/<w:(tbl|txbxContent)\b|<v:textbox\b/.test(xml)&&sections.every(s=>Number(attr(tag(s,'cols'),'num')||1)===1))
  add('page','最小字号','不低于 9 磅',every(visible,p=>every(p.runs,r=>r.size>=9)))
  add('page','内容完整','核对三行日期及四栏正文',dates.every(p=>p&&date.test(p.txt))&&[edu,jobText,skill,self].every(a=>a.length))
  // The reference is a teacher file. Only student submissions carry the requested filename.
  const file=preflight?name+'-简历.docx':String(fileName||'')
  add('filename','文件名','姓名-简历.docx',!!name&&tidy(file)===tidy(name+'-简历.docx'),preflight?'试评使用规范文件名':file.slice(0,120)||'未提供文件名')
  return ids.map(id=>checks[id]||null)
}
