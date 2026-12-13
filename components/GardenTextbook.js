'use client'

import { useRef, useState } from 'react'
import Link from 'next/link'

// Both releases are published by the author. Keep the original runtime,
// narration and asset requests in a separate origin, outside Cradle's AI flow.
const editions = [
  'https://jimliu.github.io/taohuayuan/legacy/v1/',
  'https://s.baoyu.io/files/taohuayuan/index.html',
]

const styles = `
.rsx .book-bar{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:6px 18px;padding:8px 18px;padding-top:calc(8px + env(safe-area-inset-top,0px));background:#f4efe4;color:#4c483d;border-bottom:1px solid #ded6c5;font-size:13px;flex:none}
.rsx .book-bar a{text-decoration:none;color:inherit}
.rsx .book-bar a:hover,.rsx .book-bar .book-actions button:hover{color:#8e3226}
.rsx .book-nav,.rsx .book-actions,.rsx .book-credit{display:flex;align-items:center;white-space:nowrap;gap:16px}
.rsx .book-nav>a{padding-right:16px;border-right:1px solid #cec5b4}
.rsx .book-credit strong{color:#302c25;font-size:17px;font-weight:500;letter-spacing:.15em}
.rsx .book-credit a{color:#736a58;font-size:12px}
.rsx .book-actions button{cursor:pointer;border:0;background:none;font:inherit;color:inherit;padding:6px 0}
.rsx .book-stage{position:relative;flex:1;min-height:0;background:#efe9da}
.rsx .book-stage iframe{display:block;width:100%;height:100%;border:0}
.rsx .book-loading{position:absolute;inset:0;display:grid;place-content:center;text-align:center;gap:10px;pointer-events:none;background:#efe9da;color:#665c4d;font-size:14px;letter-spacing:.12em}
@media(max-width:800px){
 .rsx .book-bar{padding-inline:12px;gap:4px 10px}
 .rsx .book-actions,.rsx .book-nav{gap:10px}
 .rsx .book-nav>a{padding-right:10px}
 .rsx .book-credit{order:3;width:100%;justify-content:center;gap:10px}
 .rsx .book-credit strong{font-size:15px}
}
@media(max-width:400px){.rsx .book-bar{font-size:12px}.rsx .book-actions{gap:8px}.rsx .book-nav,.rsx .book-nav .garden-mode{gap:7px}.rsx .book-nav>a{padding-right:7px}}
@media(max-height:500px) and (min-width:520px){.rsx .book-credit{display:none}.rsx .book-bar{padding-block:3px}}
`

export default function GardenTextbook({ modeSwitch }) {
  const [edition, setEdition] = useState(0)
  const [loading, setLoading] = useState(true)
  const frame = useRef(null)
  const src = editions[edition]
  async function expand() {
    try {
      await frame.current.requestFullscreen()
    } catch {
      window.open(src, '_blank', 'noopener,noreferrer')
    }
  }
  return <>
    <style>{styles}</style>
    <header className="book-bar">
      <div className="book-nav"><Link href="/residency">← 驻地</Link>{modeSwitch}</div>
      <div className="book-credit">
        <strong>桃花源记</strong>
        <a href="https://github.com/JimLiu/taohuayuan" target="_blank" rel="noopener noreferrer" title="查看原作仓库">陶渊明 著 · 李立宏 读 · 宝玉 制作 ↗</a>
      </div>
      <div className="book-actions">
        <button type="button" title="换源将重新载入篇目" onClick={() => { setLoading(true); setEdition(1 - edition) }}>{edition ? '主线路' : '备用线路'}</button>
        <button type="button" onClick={expand}>全屏</button>
        <a href={src} target="_blank" rel="noopener noreferrer">独立打开 ↗</a>
      </div>
    </header>
    <div className="book-stage">
      <iframe key={src} ref={frame} src={src} title="桃花源记 · 豁然开朗 · 三维漫游"
        allowFullScreen allow="autoplay; fullscreen" referrerPolicy="no-referrer"
        sandbox="allow-scripts allow-same-origin allow-pointer-lock"
        onLoad={() => setLoading(false)} />
      {loading && <div className="book-loading" role="status">正在载入《桃花源记》<small>若等待过久，可切换上方线路</small></div>}
    </div>
  </>
}
