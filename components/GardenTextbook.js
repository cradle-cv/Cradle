'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'

// Link to each creator's published player. No copied artwork, API tokens or inference.
const peach = {
  title: '桃花源记 · 豁然开朗 · 三维漫游',
  credit: '陶渊明 著 · 李立宏 读 · 宝玉 制作',
  repo: 'https://github.com/JimLiu/taohuayuan',
  src: 'https://jimliu.github.io/taohuayuan/legacy/v1/',
  alternate: 'https://s.baoyu.io/files/taohuayuan/index.html',
}
const honglou = {
  title: '红楼梦 · 红楼大观 · 随文笺本',
  credit: '红楼大观 · Felix 制作',
  post: 'https://x.com/fudge199/status/2139260770563309881',
  src: 'https://honglou-daguan-108.vercel.app/',
}
const scroll = {
  title: '千里江山图 · 互动长卷',
  credit: '王希孟 绘 · superdiaodiao 制作',
  repo: 'https://github.com/superdiaodiao/qianli-jiangshan-tu',
  src: 'https://superdiaodiao.github.io/qianli-jiangshan-tu/',
}
const tour = {
  title: '千里江山图 · 长桥水亭 · 三维漫游',
  credit: '原画 王希孟 · qing233729-dev 制作',
  repo: 'https://github.com/qing233729-dev/qianli-jiangshan-tu',
  src: 'https://qing233729-dev.github.io/qianli-jiangshan-tu/',
}

const styles = `
.rsx .book-bar{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:5px 14px;padding:8px 18px;padding-top:calc(8px + env(safe-area-inset-top,0px));background:#f4efe4;color:#4c483d;border-bottom:1px solid #ded6c5;font-size:13px;flex:none}
.rsx .book-bar a{text-decoration:none;color:inherit}
.rsx .book-bar a:hover,.rsx .book-bar .book-actions button:hover{color:#8e3226}
.rsx .book-nav,.rsx .book-actions,.rsx .book-credit{display:flex;align-items:center;white-space:nowrap;gap:16px}
.rsx .book-nav>a{padding-right:16px;border-right:1px solid #cec5b4}
.rsx .book-credit{flex-direction:column;gap:3px;justify-self:center}
.rsx .book-credit .garden-mode button{font-size:16px}
.rsx .book-credit a{color:#736a58;font-size:12px}
.rsx .book-actions{justify-self:end}
.rsx .book-actions button{cursor:pointer;border:0;background:none;font:inherit;color:inherit;padding:6px 0}
.rsx .book-views{display:flex;gap:2px;padding:2px;background:#e9e2d3;border-radius:4px}
.rsx .book-views button{padding:5px 9px;border-radius:3px}
.rsx .book-views button[aria-pressed=true]{background:#fffcf5;color:#8e3226;box-shadow:0 1px 2px #48371f21}
.rsx .book-stage{position:relative;flex:1;min-height:0;background:#efe9da}
.rsx .book-stage iframe{display:block;width:100%;height:100%;border:0}
.rsx .book-loading{position:absolute;inset:0;display:grid;place-content:center;text-align:center;gap:10px;pointer-events:none;background:#efe9da;color:#665c4d;font-size:14px;letter-spacing:.12em}
@media(max-width:860px){
 .rsx .book-bar{grid-template-columns:auto 1fr;padding-inline:12px;gap:4px 10px}
 .rsx .book-actions,.rsx .book-nav,.rsx .book-nav .garden-mode{gap:10px}
 .rsx .book-nav>a{padding-right:10px}
 .rsx .book-credit{grid-row:2;grid-column:1/-1;flex-direction:row;gap:14px}
 .rsx .book-credit .garden-mode button{font-size:15px}
}
@media(max-width:520px){
 .rsx .book-bar{font-size:12px;gap:5px 6px;padding-inline:9px}
 .rsx .book-actions,.rsx .book-nav,.rsx .book-nav .garden-mode{gap:7px}
 .rsx .book-nav>a{padding-right:7px}
 .rsx .book-nav .garden-mode button{font-size:13px;letter-spacing:.03em}
 .rsx .book-credit{flex-direction:column;gap:2px}
 .rsx .book-credit a{font-size:11px}
 .rsx .book-views button{padding:5px}
 .rsx .book-open>span{display:none}
}
@media(max-width:370px){
 .rsx .book-bar{padding-inline:6px}
 .rsx .book-actions,.rsx .book-nav,.rsx .book-nav .garden-mode{gap:4px}
 .rsx .book-nav>a{padding-right:4px}
 .rsx .book-views button{padding-inline:3px}
}
@media(max-height:500px) and (min-width:520px){
 .rsx .book-bar{padding-block:3px}
 .rsx .book-credit .garden-mode button{font-size:13px;padding-block:1px}
 .rsx .book-credit a{font-size:11px}
}
`

function CopyPost() {
  const [copied, setCopied] = useState(false)
  useEffect(() => {
    if (!copied) return
    const timer = setTimeout(() => setCopied(false), 3000)
    return () => clearTimeout(timer)
  }, [copied])
  async function copy() {
    try {
      await navigator.clipboard.writeText(honglou.post)
      setCopied(true)
    } catch {
      window.prompt('复制原帖链接，粘贴到下方入园页', honglou.post)
    }
  }
  return <button type="button" onClick={copy} aria-live="polite" title="首次入园时，复制原帖链接并粘贴到阅读器中">{copied ? '已复制' : '复制原帖'}</button>
}

function BookFrame({ frame, src, title, hint }) {
  const [loading, setLoading] = useState(true)
  return <div className="book-stage">
    <iframe ref={frame} src={src} title={title}
      allowFullScreen allow="autoplay; fullscreen" referrerPolicy="no-referrer"
      sandbox={src === honglou.src
        ? 'allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-downloads'
        : 'allow-scripts allow-same-origin allow-pointer-lock'}
      onLoad={() => setLoading(false)} />
    {loading && <div className="book-loading" role="status">正在载入{title.split(' · ')[0]}<small>{hint}</small></div>}
  </div>
}

export default function GardenTextbook({ modeSwitch, reading, setReading }) {
  const [alternate, setAlternate] = useState(false)
  const frame = useRef(null)
  const painting = reading.book === 'jiangshan'
  const work = painting ? (reading.tour ? tour : scroll) : reading.book === 'honglou' ? honglou : peach
  const src = work === peach && alternate ? peach.alternate : work.src

  function select(book, tourView = false) {
    if (book === reading.book && tourView === reading.tour) return
    const url = new URL(window.location.href)
    url.searchParams.set('mode', 'textbook')
    if (book !== 'taohuayuan') url.searchParams.set('book', book)
    else url.searchParams.delete('book')
    if (tourView) url.searchParams.set('view', '3d')
    else url.searchParams.delete('view')
    window.history.replaceState(null, '', url.pathname + url.search + url.hash)
    setReading({ book, tour: tourView })
  }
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
        <div className="garden-mode" role="group" aria-label="藝境篇目">
          <button type="button" aria-pressed={work === peach} onClick={() => select('taohuayuan')}>桃花源记</button>
          <button type="button" aria-pressed={work === honglou} onClick={() => select('honglou')}>红楼梦</button>
          <button type="button" aria-pressed={painting} onClick={() => select('jiangshan', reading.tour)}>千里江山图</button>
        </div>
        <a href={work.post || work.repo} target="_blank" rel="noopener noreferrer" title={work.post ? '查看作者原帖' : '查看原作仓库'}>{work.credit} ↗</a>
      </div>
      <div className="book-actions">
        {work === honglou && <CopyPost />}
        {painting ? <div className="book-views" role="group" aria-label="观画方式">
          <button type="button" aria-pressed={!reading.tour} onClick={() => select('jiangshan')}>长卷</button>
          <button type="button" aria-pressed={reading.tour} onClick={() => select('jiangshan', true)}>漫游</button>
        </div> : work === peach && <button type="button" title="换源将重新载入篇目" onClick={() => setAlternate(!alternate)}>{alternate ? '主线路' : '备用线路'}</button>}
        <button type="button" onClick={expand}>全屏</button>
        <a className="book-open" href={src} target="_blank" rel="noopener noreferrer" aria-label="独立打开"><span>独立</span>打开 ↗</a>
      </div>
    </header>
    <BookFrame key={src} frame={frame} src={src} title={work.title}
      hint={painting ? '可在上方切换长卷与漫游，或独立打开' : work === honglou ? '若等待过久，可在上方独立打开' : '若等待过久，可切换上方线路'} />
  </>
}
