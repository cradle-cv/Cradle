import {test} from 'node:test'
import assert from 'node:assert/strict'
import {auditCriteria} from '../app/api/lulu-smart/audit.mjs'
import {resumeChecks} from '../app/api/lulu-smart/resume.mjs'

test('incomplete or unverified reference checks flag the affected items and preserve the draft',()=>{
  const criteria=['smart','manual','size','smart','smart'].map((mode,i)=>({mode,label:String(i),pts:20}))
  const answer={criteria,masterDoc:{name:'teacher.docx',file:'sample'}}
  const snapshot=structuredClone(answer)
  const ok={matched:20,checks:[{ok:true}]}
  const issues=auditCriteria(answer,(a,bytes,name,preflight)=>{
    assert.equal(preflight,true)
    assert.equal(bytes,'sample')
    return {details:[{pending:true},null,ok,{matched:20,checks:[]},{matched:10,checks:[{where:'段落',ok:false}]}]}
  })
  assert.deepEqual(issues.map(x=>x.index),[0,3,4])
  assert.equal(issues[2].reason,'段落')
  assert.deepEqual(answer,snapshot)
  assert.deepEqual(auditCriteria({criteria:[criteria[1]]},()=>assert.fail()),[])
})

test('right tab stops require an actual Tab, not spaces; no file identity shortcut',()=>{
  const criteria=[
    '学校和两段经历均使用 17.4 厘米右对齐制表位及 Tab 键，三处日期右端对齐',
    '“教育背景”标题深蓝色（16324F）',
    '上传的 Word 文档按“姓名-简历.docx”命名'
  ].map(label=>({label,mode:'smart'}))
  // Empty ZIP directory, no styles or page-count metadata.
  const buf=Buffer.alloc(22)
  buf.writeUInt32LE(0x06054b50)
  const ps=['小明','教育背景 ','大学专业2026.09','实践经历','实习甲2026.10','实习乙2026.11'].map((t,i)=>({t,i,runs:[{t,color:'16324f'}]}))
  function run(tab,pos,name){
    const xml=ps.map(()=>'<w:p><w:pPr><w:tabs><w:tab w:val="right" w:pos="'+pos+'"/></w:tabs></w:pPr><w:r><w:t>名称</w:t>'+tab+'<w:t>2026.09</w:t></w:r></w:p>').join('')
    return resumeChecks(criteria,buf,xml,ps,name,false).map(row=>row.filter(c=>c.ok).length)
  }
  assert.deepEqual(run('<w:tab/>',9865,'小明-简历.docx'),[3,1,1])
  assert.deepEqual(run('     ',9865,'作业.docx'),[0,1,0])
  assert.deepEqual(run('<w:tab/>',7100,'小明-简历.docx'),[0,1,1])
})

import {parseAiResult,calibrateAi,calibrated} from '../app/api/lulu-smart/ai-grade.mjs'
test('AI validation rejects missing, out-of-range and invented evidence',()=>{
 const criteria=[{category:'格式',label:'标题',mode:'smart',pts:100}],evidence={paragraphs:[{id:1}]},good=[{index:0,score:88,reason:'标题清楚',paragraphs:[1],uncertain:false}];
 assert.equal(parseAiResult(good,criteria,evidence).score,88)
 for(const v of [[],[{...good[0],score:101}],[{...good[0],paragraphs:[9]}]])assert.throws(()=>parseAiResult(v,criteria,evidence))
 assert.equal(parseAiResult([{...good[0],uncertain:true}],criteria,evidence).pending,100)
})
test('AI calibration distinguishes reference and source and is invalidated by rubric changes',async()=>{
 const a={gradingProfile:'visual',criteria:[{mode:'smart',pts:100}],masterDoc:{file:'master'},sourceDoc:{file:'source'}};
 const good=await calibrateAi(a,async(_,d)=>({score:d.file==='master'?96:40,pending:0}));assert.equal(good.passed,true);a.aiCalibration=good.calibration;assert.equal(calibrated(a),true);a.criteria[0].label='changed';assert.equal(calibrated(a),false);
 assert.equal((await calibrateAi(a,async()=>({score:96,pending:0}))).passed,false)
})

import {teacherApproval} from '../app/api/lulu-smart/ai-grade.mjs'
test('teacher approval enables AI without inventing an automated trial and expires when rubric changes',()=>{const a={gradingProfile:'visual',criteria:[{mode:'smart',label:'标题',pts:100}],sourceDoc:{file:'source'},masterDoc:{file:'master'}};a.aiCalibration=teacherApproval(a,'teacher');assert.equal(a.aiCalibration.method,'teacher-confirmed');assert.equal(a.aiCalibration.passed,undefined);assert.equal(calibrated(a),true);a.gradingProfile='strict';assert.equal(calibrated(a),false);assert.throws(()=>teacherApproval({...a,criteria:[{mode:'manual',pts:100}]},'teacher'))})

import {retryGradeAi,mergeAiRetry,aiFailureCode} from '../app/api/lulu-smart/ai-grade.mjs'
test('AI retry handles provider limit without repeating successful requests',async()=>{let attempts=0;const result=await retryGradeAi({}, {},{grade:async()=>{if(++attempts===1)throw Object.assign(Error('busy'),{status:429});return {score:90}},sleep:async()=>{}});assert.equal(attempts,2);assert.equal(result.score,90);assert.equal(aiFailureCode({status:429}),'rate_limit')})
test('AI recovery preserves existing and teacher-marked grades',()=>{const old={details:[{key:'0',total:40,matched:35,pending:false,teacherMarked:true},{key:'1',total:60,matched:0,pending:true,smartPending:true}],pending:60,score:35};const fresh={details:[{key:'0',total:40,matched:40,pending:false},{key:'1',total:60,matched:55,pending:false}]};const next=mergeAiRetry(old,fresh);assert.equal(next.score,90);assert.equal(next.pending,0);assert.equal(next.details[0].matched,35)})
