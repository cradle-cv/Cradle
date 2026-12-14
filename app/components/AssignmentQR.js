'use client'
import {useEffect,useMemo,useState} from 'react'
import {qrMatrix,qrSvgPath} from '../zhitiao/qr'
import './assignment-qr.css'
export const assignmentUrl=(id,origin='https://www.cradle.art')=>origin+'/aistudy/studio?task='+encodeURIComponent(id)
export default function AssignmentQR({id,title='作业'}){
 const [origin,setOrigin]=useState('https://www.cradle.art'),[large,setLarge]=useState(false)
 useEffect(()=>{setOrigin(window.location.origin)},[])
 const href=assignmentUrl(id,origin),matrix=useMemo(()=>qrMatrix(href),[href]),path=useMemo(()=>qrSvgPath(matrix),[matrix]),size=matrix.length+8
 const graphic=<svg xmlns="http://www.w3.org/2000/svg" viewBox={'-4 -4 '+size+' '+size} shapeRendering="crispEdges" role="img" aria-label={'扫码进入'+title}><rect x="-4" y="-4" width={size} height={size} fill="#fff"/><path d={path} fill="#000"/></svg>
 useEffect(()=>{if(!large)return;const escape=e=>{if(e.key==='Escape')setLarge(false)};window.addEventListener('keydown',escape);return()=>window.removeEventListener('keydown',escape)},[large])
 if(!id)return null
 return <div className="assignment-qr"><button type="button" className="assignment-qr-trigger" onClick={()=>setLarge(true)} aria-label={'放大'+title+'的二维码'}>{graphic}<span>手机扫码 · 点击放大</span></button>{large&&<div className="assignment-qr-overlay" onClick={()=>setLarge(false)}><section role="dialog" aria-modal="true" aria-label="作业二维码" className="assignment-qr-dialog" onClick={e=>e.stopPropagation()}><button type="button" className="assignment-qr-close" autoFocus onClick={()=>setLarge(false)}>关闭 ×</button><h2>{title}</h2>{graphic}<p>手机扫码进入学生作业页面</p><a href={href} target="_blank" rel="noreferrer">打开学生作业</a></section></div>}</div>
}
