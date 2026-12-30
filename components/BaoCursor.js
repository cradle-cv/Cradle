'use client'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { drawBao, followPointer } from './baoMotion'

const coats = [
  ['玄猫', '#191921', '#393644', '#ffc445', 'solid'],
  ['栗子', '#704331', '#341e1d', '#ffc357', 'solid'],
  ['橘子', '#e99b47', '#a04b24', '#a7cf8a', 'tabby'],
  ['雪团', '#faf3e3', '#bfb8ae', '#74c7ed', 'solid'],
  ['墨宝', '#343440', '#161420', '#ffce68', 'socks'],
  ['奶牛', '#fffaec', '#453f4b', '#95cd9a', 'patch'],
  ['银杏', '#a4a8ad', '#525967', '#f7ca64', 'tabby'],
]
const markings = { solid: '纯色', tabby: '虎斑', patch: '花斑', socks: '白袜' }
const collars = { none: '无', red: '#c64344', teal: '#238784', violet: '#9a75cf' }
function coat([, fur, mark, eyes, pattern]) {
  return { fur, mark, eyes, pattern }
}
const defaults = { ...coat(coats[0]), size: 70, collar: 'none' }
function savedLook(key) {
  const look = { ...defaults }
  try {
    const value = JSON.parse(localStorage.getItem(key))
    if (!value) return look
    for (const k of ['fur', 'mark', 'eyes']) if (/^#[\da-f]{6}$/i.test(value[k])) look[k] = value[k]
    if (Object.hasOwn(markings, value.pattern)) look.pattern = value.pattern
    if (Object.values(collars).includes(value.collar)) look.collar = value.collar
    if (Number.isInteger(value.size) && value.size >= 48 && value.size <= 124) look.size = value.size
    if ('enabled' in value && Object.entries(coat(coats[1])).every(([k, v]) => value[k] === v))
      Object.assign(look, coat(coats[0]))
  } catch {}
  return look
}

export function useBaoLook(userId) {
  const key = 'cradle:bao:mouse:v1:' + userId
  const [look, set] = useState(() => savedLook(key))
  function update(patch) {
    const next = { ...look, ...patch }
    set(next)
    try {
      localStorage.setItem(key, JSON.stringify(next))
    } catch {}
  }
  return [look, update]
}

// Reuse the seated pose in the dock. Touch devices keep BAO's profile picture.
export function BaoDock({ look, active, image }) {
  const ref = useRef(null)
  useLayoutEffect(() => {
    const ctx = ref.current.getContext('2d')
    if (ctx) drawBao(ctx, look, { time: 1.4, yaw: -0.49, headYaw: -0.4 })
  }, [look])
  return (
    <>
      <style>{`
        [data-bao-seat] { display:none }
        @media (any-hover:hover) and (any-pointer:fine) {
          [data-bao-dock] img { display:none }
          [data-bao-seat] { display:block }
        }
      `}</style>
      <img src={image} alt="BAO" draggable={false} className="w-full h-full object-contain" />
      <canvas
        ref={ref}
        data-bao-seat
        aria-hidden="true"
        width={192}
        height={192}
        style={{
          width: 72,
          height: 72,
          maxWidth: 'none',
          marginLeft: -14,
          marginTop: -4,
          opacity: active ? 0.29 : 1,
          transition: 'opacity .16s',
          filter: 'drop-shadow(0 1px 1px #110b2438)',
        }}
      />
    </>
  )
}

export function BaoCursor({ look, origin, onStop }) {
  const ref = useRef(null)
  const dot = useRef(null)
  useLayoutEffect(() => followPointer(ref.current, dot.current, look, origin, onStop), [look, origin, onStop])
  const layer = {
    position: 'fixed',
    left: 0,
    top: 0,
    pointerEvents: 'none',
    userSelect: 'none',
    maxWidth: 'none',
    willChange: 'transform',
  }
  return (
    <>
      <style>
        {
          'html[data-bao-playing],html[data-bao-playing] *,html[data-bao-playing] *::before,html[data-bao-playing] *::after{cursor:none!important}'
        }
      </style>
      <canvas
        hidden
        ref={ref}
        data-bao-follower
        aria-hidden="true"
        width={192}
        height={192}
        style={{
          ...layer,
          width: look.size,
          height: look.size,
          zIndex: 2147483646,
          filter: 'drop-shadow(0 1px 1px #110b242b)',
        }}
      />
      <span
        hidden
        ref={dot}
        data-bao-ball
        aria-hidden="true"
        style={{
          ...layer,
          width: 10,
          height: 10,
          boxSizing: 'border-box',
          borderRadius: '50%',
          border: '1.5px solid white',
          boxShadow: '0 0 0 0.6px #0006, 0 1px 2px #0004',
          background: 'radial-gradient(circle at 32% 27%, #60616b, #191923 29%, #07070b 75%)',
          zIndex: 2147483647,
        }}
      />
    </>
  )
}

function Preview({ look }) {
  const ref = useRef(null)
  useEffect(() => {
    const ctx = ref.current.getContext('2d')
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
    const start = performance.now()
    function render() {
      const t = ((performance.now() - start) / 1000) % 7
      const mode = reduced
        ? 'sit'
        : t < 1.4
          ? 'run'
          : t < 2
            ? 'swat'
            : t < 3
              ? 'roll'
              : t < 4.7
                ? 'wash'
                : t < 6
                  ? 'sleep'
                  : 'sit'
      drawBao(ctx, look, {
        mode,
        time: t + 1,
        phase: t * 11,
        yaw: mode === 'run' ? 1.05 : 0.47,
        progress: mode === 'roll' ? t - 2 : mode === 'swat' ? (t - 1.4) / 0.6 : 0,
      })
    }
    render()
    if (reduced) return
    const timer = setInterval(render, 40)
    return () => clearInterval(timer)
  }, [look])
  return (
    <canvas
      aria-hidden="true"
      ref={ref}
      width={300}
      height={300}
      style={{ width: look.size + 16, height: look.size + 16 }}
    />
  )
}

export function BaoSettings({ look, update }) {
  const row = { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }
  const pill = (on) => ({
    fontSize: 12,
    padding: '7px 0',
    borderRadius: 9,
    background: on ? '#f1ebff' : '#fff',
    border: '1px solid ' + (on ? '#8960d6' : '#e6e3eb'),
    color: on ? '#6834b5' : '#47414f',
    cursor: 'pointer',
  })
  return (
    <section style={{ fontSize: 13, color: '#3c3347', display: 'grid', gap: 16 }}>
      <div>
        <strong>猫猫鼠标</strong>
        <p style={{ fontSize: 12, lineHeight: 1.7, marginTop: 4, color: '#72667e' }}>
          鼠标移入右侧黑猫开始互动，离开后再次移入或按 Esc 退出。点击黑猫可打开平行体。
        </p>
      </div>
      <div
        style={{
          height: 124,
          display: 'grid',
          placeItems: 'center',
          background: 'radial-gradient(ellipse at 50% 65%, #fffdf6, #eee8fc)',
          borderRadius: 16,
        }}
      >
        <Preview look={look} />
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 6 }}>
        {coats.map((c) => {
          const on = Object.entries(coat(c)).every(([k, v]) => look[k] === v)
          return (
            <button
              type="button"
              key={c[0]}
              aria-pressed={on}
              style={pill(on)}
              onClick={() => update(coat(c))}
            >
              <span
                style={{
                  display: 'inline-block',
                  width: 13,
                  height: 13,
                  borderRadius: '50%',
                  verticalAlign: '-2px',
                  marginRight: 6,
                  background: c[1],
                  border: '1px solid #251b2426',
                  boxShadow: 'inset -4px -2px 0 ' + c[2],
                }}
              />
              {c[0]}
            </button>
          )
        })}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 5 }}>
        {Object.entries(markings).map(([pattern, name]) => (
          <button
            type="button"
            key={pattern}
            aria-pressed={look.pattern === pattern}
            style={pill(look.pattern === pattern)}
            onClick={() => update({ pattern })}
          >
            {name}
          </button>
        ))}
      </div>
      <div style={row}>
        {[
          ['fur', '毛色'],
          ['mark', '斑纹'],
          ['eyes', '眼睛'],
        ].map(([k, name]) => (
          <label key={k} style={{ ...row, gap: 4 }}>
            <input
              aria-label={name}
              type="color"
              style={{ padding: 0, width: 30, height: 30, border: 0, background: 'none', cursor: 'pointer' }}
              value={look[k]}
              onChange={(e) => update({ [k]: e.target.value })}
            />
            {name}
          </label>
        ))}
      </div>
      <label style={row}>
        项圈
        <select
          value={look.collar}
          onChange={(e) => update({ collar: e.target.value })}
          style={{ background: '#faf8fc', borderRadius: 8, padding: '6px 10px', color: '#3c3347' }}
        >
          {Object.values(collars).map((v, i) => (
            <option key={v} value={v}>
              {['不佩戴', '朱红', '松绿', '紫藤'][i]}
            </option>
          ))}
        </select>
      </label>
      <label style={row}>
        大小
        <input
          aria-label="大小"
          type="range"
          min="48"
          max="124"
          step="2"
          style={{ flex: 1, minWidth: 48, accentColor: '#7746bc' }}
          value={look.size}
          onChange={(e) => update({ size: Number(e.target.value) })}
        />
        <span>{look.size} px</span>
      </label>
      <p style={{ fontSize: 12, lineHeight: 1.8, color: '#72667e' }}>
        小球中心就是点击位置。试试点击、拖动、滚轮，或快速左右晃动鼠标。停一会儿，它会洗脸、伸懒腰、打盹。
      </p>
      <div style={row}>
        <small>设置保存在本机浏览器</small>
        <button
          type="button"
          style={{ color: '#7142a8', cursor: 'pointer' }}
          onClick={() => update(defaults)}
        >
          恢复默认
        </button>
      </div>
    </section>
  )
}
