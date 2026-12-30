import { drawBao } from './baoCat'
export { drawBao }
const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n))
const ease = (a, b, rate, dt) => a + (b - a) * (1 - Math.exp(-dt * rate))

// The ball never interpolates. Only the pose, orientation and distance to the paws ease.
export function followPointer(canvas, ball, look, origin, onStop) {
  const ctx = canvas.getContext('2d')
  if (!ctx) {
    onStop()
    return
  }
  const unit = look.size / 96
  const root = document.documentElement
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  const listeners = new AbortController()
  const options = { passive: true, capture: true, signal: listeners.signal }
  let { x, y } = origin
  let last = performance.now(),
    moved = last,
    painted = -Infinity
  let lastLeap = -Infinity
  let frame = 0,
    paused = true,
    press = null,
    action = null
  let sign = -1,
    heading = -1,
    yaw = -0.49,
    turn = 0,
    phase = 0,
    gait = 0,
    rest = 0,
    speed = 0
  let travel = 0,
    dxSum = 0,
    peak = x,
    previous = 0,
    flips = []
  let lagX = 0,
    lagY = 0
  let reachX = -15,
    reachY = 9
  function play(mode, duration, direction = 1) {
    action = { mode, start: performance.now(), duration, direction }
  }
  function placeCat() {
    // Keep the body inside the window when the ball touches a corner.
    const cx = clamp(x - (reachX + lagX) * unit, 23 * unit, innerWidth - 23 * unit)
    const cy = clamp(y - (reachY + lagY) * unit, 49 * unit, innerHeight - 9 * unit)
    canvas.style.transform = 'translate3d(' + (cx - 48 * unit) + 'px,' + (cy - 68 * unit) + 'px,0)'
    return { x: (x - cx) / unit, y: (y - cy) / unit }
  }
  function show() {
    ball.style.transform = 'translate3d(' + (x - 5) + 'px,' + (y - 5) + 'px,0)'
    placeCat()
    if (paused) {
      paused = false
      last = moved = performance.now()
      painted = -Infinity
      tick(last)
      canvas.hidden = ball.hidden = false
      root.setAttribute('data-bao-playing', '')
    }
  }
  function hide() {
    paused = true
    cancelAnimationFrame(frame)
    root.removeAttribute('data-bao-playing')
    canvas.hidden = ball.hidden = true
    press = action = null
    flips = []
    lagX = lagY = speed = gait = travel = turn = dxSum = 0
  }
  function tick(now) {
    if (paused) return
    frame = requestAnimationFrame(tick)
    const idle = now - moved
    if (action && now - action.start >= action.duration) action = null
    const dragging = press?.drag
    const mode = reduced
      ? 'sit'
      : dragging
        ? 'hold'
        : action?.mode ||
          (idle < 95 || gait > 0.15
            ? 'run'
            : idle > 11600
              ? 'sleep'
              : idle > 8200 && idle < 9900
                ? 'stretch'
                : idle > 3300 && idle < 5150
                  ? 'wash'
                  : 'sit')
    const slow = !action && !dragging && idle > 650 && (mode === 'sit' || (mode === 'sleep' && rest > 0.99))
    if ((reduced || slow) && now - painted < (reduced ? 200 : 65) && canvas.dataset.pose === mode) return
    const dt = clamp((now - last) / 1000, 0, 0.065)
    last = painted = now
    const progress = action
      ? clamp((now - action.start) / action.duration, 0, 1)
      : mode === 'wash'
        ? (idle - 3300) / 1850
        : mode === 'stretch'
          ? (idle - 8200) / 1700
          : 0
    const walking = mode === 'run' || mode === 'pounce'
    if (x < 30 * unit) sign = -1
    if (x > innerWidth - 30 * unit) sign = 1
    const input = travel / Math.max(dt, 0.008)
    speed = ease(speed, input, travel ? 24 : 11, dt)
    const nextPace = walking && idle < 95 ? clamp(speed / 410, 0.28, 1) : 0
    gait = reduced ? 0 : ease(gait, nextPace, walking ? 20 : 26, dt)
    phase += 0.115 * Math.min(travel / unit, 11) + dt * 6 * gait
    travel = 0
    heading = reduced ? sign : ease(heading, sign, 24, dt)
    const goal = heading * (0.49 + 0.67 * gait)
    turn = ease(turn, (goal - yaw) * 11, 12, dt)
    yaw = reduced ? goal : ease(yaw, goal, 19, dt)
    rest = ease(rest, mode === 'sleep' ? 1 : 0, mode === 'sleep' ? 6 : 23, dt)
    reachX = heading * (15 + 6 * gait)
    reachY = 9 - gait * 2
    lagX = ease(lagX, 0, walking ? 23 : 45, dt)
    lagY = ease(lagY, 0, walking ? 23 : 45, dt)
    const reach = placeCat()
    if (canvas.dataset.pose !== mode) canvas.dataset.pose = mode
    drawBao(ctx, look, {
      time: reduced ? 1 : now / 1000,
      mode,
      phase,
      progress,
      yaw,
      gait,
      reach,
      rest,
      headYaw: heading * (0.4 + 0.4 * gait),
      tailLag: clamp(turn, -8, 8),
      roll: action?.direction || 1,
    })
  }
  function move(e) {
    if (e.pointerType !== 'mouse' || e.target?.tagName === 'IFRAME') {
      if (!paused) hide()
      return
    }
    const now = performance.now()
    const dx = e.clientX - x,
      dy = e.clientY - y,
      d = Math.hypot(dx, dy)
    if (!d && !paused) return
    x = e.clientX
    y = e.clientY
    if (paused) {
      peak = x
      show()
      return
    }
    if (press) {
      if (!e.buttons) press = null
      else if (Math.hypot(x - press.x, y - press.y) > 4) press.drag = true
    }
    if (now - moved > 240) {
      peak = x - dx
      previous = 0
      flips = []
      dxSum = 0
    }
    dxSum = clamp(dxSum + dx, -4, 4)
    if (Math.abs(dxSum) >= 4) {
      sign = Math.sign(dxSum)
      dxSum = 0
    }
    if (!press) {
      if (Math.abs(x - peak) > 26) {
        const dir = Math.sign(x - peak)
        if (previous && previous !== dir) flips.push(now)
        flips = flips.filter((t) => now - t < 720)
        previous = dir
        peak = x
      } else if ((x - peak) * previous > 0) peak = x
      if (flips.length >= 5) {
        play('dizzy', 1240)
        flips = []
      } else if (flips.length >= 3 && action?.mode !== 'dizzy' && action?.mode !== 'purr') {
        play('purr', 640)
      } else if (!action && now - lastLeap > 950 && (d > 76 || speed > 1150)) {
        play('pounce', 295)
        lastLeap = now
      }
    }
    // A bounded spring keeps turns soft even after a large jump between events.
    if (!reduced && !press) {
      lagX = clamp(lagX + (dx * 0.38) / unit, -7, 7)
      lagY = clamp(lagY + (dy * 0.38) / unit, -6, 6)
    }
    travel += d
    moved = now
    show()
  }
  window.addEventListener('pointermove', move, options)
  window.addEventListener(
    'pointerdown',
    (e) => {
      if (e.pointerType !== 'mouse') {
        hide()
        return
      }
      move(e)
      press = { x, y, drag: false }
      play(e.button === 2 ? 'other' : 'swat', 365)
    },
    options,
  )
  window.addEventListener(
    'pointerup',
    () => {
      if (press?.drag) play('stretch', 420)
      press = null
    },
    options,
  )
  window.addEventListener(
    'wheel',
    (e) => {
      if (!paused && !e.ctrlKey && action?.mode !== 'roll')
        play('roll', 610, Math.sign(e.deltaY || e.deltaX) || 1)
    },
    options,
  )
  window.addEventListener(
    'keydown',
    (e) => {
      if (e.key === 'Escape') onStop()
    },
    options,
  )
  window.addEventListener(
    'blur',
    (e) => {
      if (e.target === window) hide()
    },
    options,
  )
  window.addEventListener(
    'pointerout',
    (e) => {
      if (!e.relatedTarget || e.relatedTarget.tagName === 'IFRAME') hide()
    },
    options,
  )
  window.addEventListener('pointercancel', hide, options)
  window.addEventListener('dragstart', hide, options)
  document.addEventListener('visibilitychange', hide, options)
  show()
  return () => {
    listeners.abort()
    hide()
  }
}
