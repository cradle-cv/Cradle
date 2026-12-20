'use client'
import {useEffect, useMemo, useState} from 'react'
import {supabase} from '@/lib/supabase'
import {rubric} from '../../lulu/manual-grades.mjs'
import {classList, excelData, mark, stamp, summarize, visibleGroups} from './office-history.mjs'

export function useOfficeHistory(token, cls, refresh) {
  const [state,set] = useState(null)
  useEffect(() => {
    if (!token) return
    let stopped = false
    async function load() {
      try {
        const {data,error} = await supabase.rpc('aistudy_dash_office',{p_token:token,p_cls:cls})
        if (error || !Array.isArray(data)) throw Error()
        if (!stopped) set({token,cls,refresh,data})
      } catch {
        if (!stopped) set({token,cls,refresh,error:true})
      }
    }
    load()
    return () => { stopped = true }
  },[token,cls,refresh])
  return state?.token===token && state.cls===cls && state.refresh===refresh ? state : {}
}

function Overview({classes, choose}) {
  const [expanded,toggle] = useState(false)
  const [query,search] = useState('')
  const filtered = classes.filter(c=>c.cls.toLowerCase().includes(query.trim().toLowerCase()))
  const rows = expanded || query.trim() ? filtered : filtered.slice(0,5)
  return <>
    <div className="db-row oh-tools">
      <span className="db-muted">仅显示有提交的班级，按最近交卷时间排列</span>
      <input className="db-input" type="search" aria-label="查找交过作业的班级" placeholder="搜索班级" value={query} onChange={e=>search(e.target.value)}/>
    </div>
    {rows.length ? <div className="oh-classes">{rows.map(c=>
      <button type="button" className="oh-class" key={c.cls} onClick={()=>choose(c.cls)}>
        <span><strong>{c.cls}</strong><small>最近提交 {stamp(c.latest)}</small></span>
        <span>{c.tasks} 次作业 · {c.students} 人 · {c.submissions} 次提交 <b>查看 ›</b></span>
      </button>)}</div> : <p className="db-muted">{query?'没有匹配的班级':'还没有已关联班级的答卷'}</p>}
    {!query.trim() && classes.length>5 && <button type="button" className="db-ghost" onClick={()=>toggle(!expanded)}>
      {expanded?'收起班级':'展开全部有提交的班级（'+classes.length+'）'}
    </button>}
  </>
}

function StudentRows({groups, linked}) {
  return <div className="oh-people">
    {groups.map(group=>{
      const w=group[0]
      return <details key={w.id}>
        <summary><span>{w.student_name || '未填姓名'} <small>{w.sno || ''}</small></span>
          <span>{linked && <small>{group.length} 次提交</small>} <b>{mark(w)}{Number.isFinite(mark(w))?' 分':''}</b></span>
        </summary>
        {group.map((a,i)=>{
          const items=rubric(a.result)
          return <div key={a.id} className="oh-attempt">
            <div className="db-row"><strong>{linked && i===0 ? '采用成绩' : '交卷记录'} · {mark(a)}</strong>
              <small>{stamp(a.created_at)}{a.result.teacherPriorityAt?' · 教师评分':''}</small></div>
            {!!items.length && <details><summary>分项成绩（{items.length}）</summary>
              {items.map((item,k)=><div key={k} className="oh-detail">
                <span>{item.label || '第 '+(k+1)+' 项'}</span><b>{item.pending?'待评':item.matched} / {item.total}</b>
              </div>)}
            </details>}
          </div>
        })}
      </details>
    })}
  </div>
}

function ClassHistory({token,cls,refresh}) {
  const {data,error}=useOfficeHistory(token,cls,refresh)
  const [keyword,search]=useState('')
  const [student,find]=useState('')
  const [downloading,busy]=useState(false)
  const [failed,fail]=useState(false)
  const linked=!!cls
  const history=useMemo(()=>(data||[]).map(t=>summarize(t,linked)),[data,linked])
  const matches=history.filter(t=>t.title.toLowerCase().includes(keyword.trim().toLowerCase()))
    .map(t=>({...t,shown:visibleGroups(t.groups,student)})).filter(t=>t.shown.length)
  async function download(){
    busy(true);fail(false)
    try{
      const XLSX=await import('xlsx')
      const wb=XLSX.utils.book_new()
      for(const [title,rows] of Object.entries(excelData(history,cls))){
        const sheet=XLSX.utils.aoa_to_sheet(rows)
        sheet['!cols']=rows[0].map((_,i)=>({wch:[32,48,24,16,18,15,24,24][i]||14}))
        XLSX.utils.book_append_sheet(wb,sheet,title)
      }
      XLSX.writeFile(wb,cls.replace(/[\\/:*?"<>|]/g,'_')+'_Office历次作业.xlsx')
    }catch{fail(true)}finally{busy(false)}
  }
  if(error)return <p className="db-err">作业数据读取失败，请刷新看板重试。</p>
  if(!data)return <p className="db-muted" role="status">正在读取历次作业…</p>
  if(!history.length)return <p className="db-muted">当前班级暂无 Office 交卷记录。</p>
  return <>
    <div className="db-row oh-tools">
      <strong>{cls||'未关联班级'} · {history.length} 次作业</strong>
      {linked&&<button type="button" className="db-ghost" disabled={downloading} onClick={download}>{downloading?'正在导出…':'导出全班历次成绩'}</button>}
    </div>
    {failed&&<p className="db-err">导出失败，请重试。</p>}
    <div className="db-row oh-search">
      <input className="db-input" type="search" placeholder="搜索作业名称" aria-label="搜索作业名称" value={keyword} onChange={e=>search(e.target.value)}/>
      <input className="db-input" type="search" placeholder="学生姓名或学号" aria-label="搜索学生姓名或学号" value={student} onChange={e=>find(e.target.value)}/>
    </div>
    <p className="db-muted">{linked?'按登记身份统计。多次交卷取教师指定成绩，未指定时优先取已评分的最高分。均分不含待评，搜索学生不改变班级统计。':'这些答卷缺少登记班级，逐次列出，不计入各班成绩。'}</p>
    {!matches.length&&<p className="db-muted">没有符合条件的提交。</p>}
    {matches.map(t=><details className="oh-task" key={t.task+':'+Boolean(student.trim())} open={student.trim()?true:undefined}>
      <summary>
        <span><strong>{t.title}</strong><small>发布于 {stamp(t.published)}</small></span>
        <span className="oh-counts">
          {linked&&<span>提交 {t.groups.length} 人</span>}<span>{t.attempts.length} 份</span>
          <span>已评 {t.graded}</span>
          {t.groups.length>t.graded&&<span className="oh-wait">待评 {t.groups.length-t.graded}</span>}
          {linked&&<b>均分 {t.average??'暂无'}</b>}
        </span>
      </summary>
      <div className="oh-list">
        <small>{linked&&t.graded>0?'最高分 '+t.high+' · 及格 '+t.passed+'/'+t.graded+' 人 · ':''}展开姓名查看提交时间和各次得分</small>
        <StudentRows groups={t.shown} linked={linked}/>
      </div>
    </details>)}
  </>
}

export default function OfficeHistory({token,cls,choose,index,refresh}) {
  const [unlinked,showUnlinked]=useState(false)
  const classes=classList(index.data||[])
  const unknown=index.data?.find(c=>!c.cls)?.submissions
  const selected=cls || (unlinked?'':null)
  return <section className="db-card oh" id="office-history">
    <div className="db-row oh-tools">
      <h2>Office 历次作业 <small>全部时间</small></h2>
      {selected!==null?<button type="button" className="db-ghost" onClick={()=>{showUnlinked(false);choose('')}}>‹ 返回有提交的班级</button>
        :!!unknown&&<button type="button" className="db-ghost" onClick={()=>showUnlinked(true)}>未关联班级（{unknown} 份）</button>}
    </div>
    {selected!==null?<ClassHistory key={selected} token={token} cls={selected} refresh={refresh}/>
      :index.error?<p className="db-err">班级数据读取失败，请刷新看板重试。</p>
      :!index.data?<p className="db-muted">正在读取作业班级…</p>:<Overview classes={classes} choose={choose}/>}
  </section>
}
