// Original articulated BAO. Local coordinates face right, with the floor at y=23.
const tau = Math.PI * 2
const clamp = (x, a, b) => Math.max(a, Math.min(x, b))
export function drawBao(
  ctx,
  look,
  { time, phase = 0, mode = 'sit', progress = 0, face = 1, gaze = 0, tilt = 0, roll = 1 },
) {
  const { fur, mark, eyes, pattern, collar } = look
  const ink = '#231b22',
    light = '#fff3dc',
    blush = '#eaa58d'
  const run = mode === 'run',
    sleep = mode === 'sleep',
    groom = mode === 'wash'
  const tumble = mode === 'roll',
    dizzy = mode === 'dizzy',
    grab = mode === 'hold'
  const pulse = Math.sin(progress * Math.PI)
  const reach = mode === 'swat' ? Math.sin(Math.PI * Math.pow(progress, 0.65)) : 0
  const stretch = mode === 'stretch' ? pulse : 0
  const jump = mode === 'pounce' ? pulse : 0
  const bob = run ? Math.abs(Math.sin(phase)) * 3 : Math.sin(time * 2.9) * 0.7
  const curl = sleep || tumble
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height)
  ctx.save()
  ctx.scale(ctx.canvas.width / 96, ctx.canvas.height / 96)
  ctx.translate(48, 49)
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  function paint(fill, stroke, width) {
    if (fill) {
      ctx.fillStyle = fill
      ctx.fill()
    }
    if (stroke) {
      ctx.strokeStyle = stroke
      ctx.lineWidth = width
      ctx.stroke()
    }
  }
  function oval(x, y, w, h, color, border = null, width = 1.7) {
    ctx.beginPath()
    ctx.ellipse(x, y, w, h, 0, 0, tau)
    paint(color, border, width)
  }
  function curve(d, color, width = 1.5, fill = null) {
    const p = new Path2D(d)
    if (fill) {
      ctx.fillStyle = fill
      ctx.fill(p)
    }
    if (color) {
      ctx.strokeStyle = color
      ctx.lineWidth = width
      ctx.stroke(p)
    }
  }
  function line(a, b, c, d, r, col) {
    ctx.beginPath()
    ctx.moveTo(a, b)
    ctx.lineTo(c, d)
    paint(null, col, r)
  }
  oval(0, 24, 22 - jump * 8, 3.4 - jump, '#24192d26')
  ctx.scale(face, 1)
  ctx.translate(reach * 3, -bob - jump * 12 - tumble * pulse * 5)
  ctx.rotate(
    tumble
      ? roll * face * tau * (progress * progress * (3 - 2 * progress))
      : dizzy
        ? Math.sin(time * 17) * 0.27 * pulse
        : tilt - reach * 0.12 - jump * 0.13,
  )
  const tailSwing = 5 * Math.sin(time * 4 + phase * 0.28)
  const tail = curl
    ? 'M-14 14 Q-31 23 -9 22 Q3 23 5 17'
    : run || jump
      ? 'M-14 5 Q-29 9 -32 ' + (-4 + tailSwing) + ' Q-34 ' + (-10 + tailSwing) + ' -40 -6'
      : 'M-12 12 C-25 22 -36 9 -30 -3 Q-25 -15 ' + (-32 + tailSwing) + ' -16'
  curve(tail, ink, 9)
  curve(tail, fur, 5.8)
  if (!curl && pattern !== 'solid')
    oval(run || jump ? -40 : -32 + tailSwing, run || jump ? -6 : -16, 3, 3, mark)
  const base = curl ? 14 : run || jump ? 6 : 9
  function leg(x, side, front) {
    const stride = Math.sin(phase + side * Math.PI + (front ? 0 : Math.PI))
    const lift = Math.max(0, Math.cos(phase + side * Math.PI + (front ? 0 : Math.PI)))
    const toe = x + (run ? stride * 8 : 0) + (front ? 1 : -1) * (7 * jump + 5 * stretch)
    const y = 22 - (run ? lift * 7 : 0) - jump * 4
    const col = side ? fur : mark
    line(x, base, toe, y - 2, 8, ink)
    line(x, base, toe, y - 2, 5, col)
    oval(toe + 1, y - 2, 4, 2.8, pattern === 'socks' || pattern === 'patch' ? light : col, ink, 1.25)
  }
  if (!curl) {
    leg(-12, 0, false)
    leg(5, 0, true)
  }
  const back = stretch * 5
  ctx.save()
  ctx.translate(-4, base - back)
  ctx.rotate(stretch * 0.22)
  oval(0, 0, 17 + stretch * 2, curl ? 9 : 12, fur, ink)
  ctx.save()
  ctx.clip()
  if (pattern === 'tabby') {
    for (const x of [-10, -3, 4]) curve('M' + x + ' -12 q-2 5 2 9 q3 -5 2 -10Z', null, 0, mark)
  } else if (pattern === 'patch') oval(-11, -4, 10, 10, mark)
  if (pattern === 'socks' || pattern === 'patch') oval(10, 10, 12, 9, light)
  ctx.restore()
  ctx.restore()
  if (!curl) {
    leg(-12, 1, false)
    if (!groom && !reach && !grab) leg(6, 1, true)
  }
  const hx = curl ? 9 : run || jump ? 13 : 8 + stretch * 7
  const hy = curl ? 8 : run || jump ? -5 : -10 + stretch * 15 + Math.sin(time * 2) * 0.5
  if (collar !== 'none' && !curl) {
    line(hx - 10, hy + 12, hx + 8, hy + 13, 4, collar)
    oval(hx + 4, hy + 15, 3, 3, '#efba52', ink, 1.1)
  }
  ctx.save()
  ctx.translate(hx, hy)
  ctx.rotate(sleep ? 0.13 : groom ? -0.11 + Math.sin(time * 10) * 0.1 : grab ? -0.17 : gaze * 0.14)
  const twitch = mode === 'sit' && time % 3.6 < 0.28 ? 3 * Math.sin((time % 3.6) * 11) : 0
  const head =
    'M-17 -3 L-17 ' +
    (-19 + twitch) +
    ' Q-16 ' +
    (-22 + twitch) +
    ' -13 ' +
    (-20 + twitch) +
    ' L-6 -14 Q1 -16 8 -13 L16 -19 Q19 -20 18 -16 L17 -3 C24 18 -21 19 -17 -3Z'
  curve(head, ink, 1.9, fur)
  ctx.save()
  ctx.clip(new Path2D(head))
  if (pattern === 'patch') oval(-12, -6, 12, 15, mark)
  if (pattern === 'tabby') {
    for (let x = -6; x <= 6; x += 6) curve('M' + x + ' -15 l2 7 l2 -7Z', null, 0, mark)
    for (let i of [-1, 1]) {
      line(i * 17, 2, i * 13, 3, 2.6, mark)
      line(i * 17, 6, i * 13, 6, 2.2, mark)
    }
  }
  if (pattern === 'socks' || pattern === 'patch')
    curve('M-11 14 Q-10 6 -1 4 L2 -5 L6 4 Q14 7 14 14Z', null, 0, light)
  ctx.restore()
  curve('M-14 -10 L-14 ' + (-16 + twitch) + ' L-8 -12Z', null, 0, blush)
  curve('M11 -11 L15 -15 L15 -8Z', null, 0, blush)
  const blink = sleep || groom || stretch > 0.65 || time % 3.8 < 0.125
  for (let i of [-1, 1]) {
    const x = 2 + i * 7.7
    if (dizzy) {
      line(x - 2.3, -3, x + 2.3, 2, 1.8, eyes)
      line(x + 2.3, -3, x - 2.3, 2, 1.8, eyes)
    } else if (blink) {
      curve('M' + (x - 3.3) + ' 0 q3.3 3 6.6 0', ink, 2.8)
      curve('M' + (x - 3.3) + ' 0 q3.3 3 6.6 0', eyes, 1.2)
    } else {
      oval(x, -1, 4.5, 5.3, eyes, ink, 1.2)
      oval(x + 0.9, -1 + gaze * 1.5, reach || jump ? 3.3 : 2.3, 4, ink)
      oval(x - 0.6, -3 + gaze, 1.2, 1.3, 'white')
    }
    for (let j = 0; j < 2; j++) line(i * 13, 4 + j * 2, i * 21, 3 + j * 5, 1, '#b59782')
  }
  curve('M0 4 Q2 2 4 4 L2 6Z', ink, 0.7, blush)
  curve('M-1 7 q2 1 3 -1 q1 2 3 1', ink, 1.1)
  if (groom) oval(3, 9, 1.8, 1.7 + Math.sin(time * 10), blush)
  ctx.restore()
  if (!curl && (groom || reach || grab)) {
    const x = groom ? 16 : grab ? 27 : 12 + reach * 23
    const y = groom ? 3 + 4 * Math.sin(time * 10) : grab ? 1 : 18 - 26 * reach
    line(5, 9, x, y, 9, ink)
    line(5, 9, x, y, 6, fur)
    oval(x, y, 5.4, 5.3, pattern === 'socks' ? light : fur, ink, 1.4)
    oval(x + 0.5, y, 2.8, 2.2, blush)
    for (let i = -1; i <= 1; i++) oval(x + 2.6 * i, y - 2.9 + Math.abs(i), 0.9, 0.9, blush)
  }
  if (sleep || dizzy) {
    ctx.scale(face, 1)
    ctx.fillStyle = '#8b75b7'
    ctx.font = 'bold 14px system-ui'
    ctx.fillText(sleep ? 'z Z' : '✦ ✧', -11, -16 + Math.sin(time * 3) * 2)
  }
  ctx.restore()
}

export function followPointer(canvas, look) {
  const ctx = canvas.getContext('2d')
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
  let x = innerWidth - 35,
    y = innerHeight / 2,
    tx = x,
    ty = y,
    face = -1,
    phase = 0
  let last = 0,
    activity = 0,
    frame = 0,
    timer = 0,
    down = null,
    action = '',
    start = 0,
    duration = 0,
    roll = 1
  let lastX = 0,
    lastY = 0,
    turn = 0,
    reversals = 0,
    prev = 0,
    shown = false
  const size = look.size
  let lastLeap = 0
  function cancel() {
    clearTimeout(timer)
    cancelAnimationFrame(frame)
    timer = frame = 0
  }
  function hide() {
    cancel()
    shown = false
    down = null
    action = ''
    last = 0
    canvas.hidden = true
  }
  function queue() {
    if (!frame && shown) {
      clearTimeout(timer)
      frame = requestAnimationFrame(tick)
    }
  }
  function play(name, ms) {
    action = name
    start = performance.now()
    duration = ms
    queue()
  }
  function point(e) {
    if (e.pointerType === 'touch' && e.type !== 'pointerdown') return
    if (e.target?.closest?.('[data-bao-dock],input,textarea,[contenteditable="true"]')) {
      hide()
      return
    }
    const now = performance.now(),
      dx = e.clientX - lastX,
      dy = e.clientY - lastY
    const first = !shown
    if (first) {
      shown = true
      canvas.hidden = false
      reversals = turn = 0
      lastLeap = now - 200
    }
    if (first || dx || dy || e.type === 'pointerdown') {
      const gap = size * 0.52
      const sign =
        e.clientX < gap + size * 0.45
          ? -1
          : e.clientX > innerWidth - gap - size * 0.45
            ? 1
            : Math.abs(e.clientX - x) > size * 0.3
              ? Math.sign(e.clientX - x)
              : face
      tx = e.clientX - sign * gap
      ty = e.clientY + (e.clientY > innerHeight - size * 0.76 ? -1 : 1) * size * 0.29
      if (first && (reduced.matches || e.pointerType === 'touch')) {
        x = tx
        y = ty
      }
      if (!first && !down && Math.abs(dx) > 6) {
        if (now - prev > 200) reversals = 0
        if (turn && Math.sign(dx) !== turn) reversals++
        turn = Math.sign(dx)
        prev = now
        if (reversals >= 4 && action !== 'dizzy') {
          play('dizzy', 1050)
          reversals = 0
        }
      }
      if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 5) action = 'hold'
      // A high polling rate mouse can move far in many tiny events.
      if (
        !first &&
        !down &&
        (!action || action === 'swat') &&
        now - lastLeap > 720 &&
        Math.hypot(tx - x, ty - y) > size * 2.2
      ) {
        lastLeap = now
        play('pounce', 380)
      }
      lastX = e.clientX
      lastY = e.clientY
      activity = now
      queue()
    }
  }
  function press(e) {
    if (e.button !== 0 || !e.isPrimary) return
    point(e)
    if (!shown) return
    down = { x: e.clientX, y: e.clientY }
    play('swat', 380)
  }
  function release() {
    if (action === 'hold' || (down && canvas.dataset.pose === 'hold')) play('stretch', 510)
    down = null
  }
  function wheel(e) {
    if (!shown || e.ctrlKey || action === 'roll' || !e.deltaY) return
    roll = Math.sign(e.deltaY)
    activity = performance.now()
    play('roll', 630)
  }
  function tick(now) {
    frame = 0
    const dt = Math.min(0.045, Math.max(0.001, (now - last) / 1000 || 0.016))
    last = now
    const edge = size * 0.44
    tx = clamp(tx, edge, innerWidth - edge)
    ty = clamp(ty, edge, innerHeight - edge)
    const dx = tx - x,
      dy = ty - y,
      d = Math.hypot(dx, dy)
    const k = reduced.matches || d < 0.5 ? 1 : Math.min(1 - Math.exp(-10 * dt), (1700 * dt) / d)
    x = clamp(x + dx * k, edge, innerWidth - edge)
    y = clamp(y + dy * k, edge, innerHeight - edge)
    if (Math.abs(lastX - x) > 4) face = Math.sign(lastX - x)
    phase = (phase + (d * k * 5) / size) % tau
    const age = now - activity
    if (action !== 'hold' && now - start >= duration) action = ''
    const moving = d > 3 && !reduced.matches
    let mode =
      action ||
      (moving
        ? 'run'
        : down
          ? 'hold'
          : age > 11500
            ? 'sleep'
            : age > 8500 && age < 10100
              ? 'stretch'
              : age > 3400 && age < 5700
                ? 'wash'
                : 'sit')
    if (reduced.matches) mode = age > 11500 ? 'sleep' : 'sit'
    canvas.style.transform =
      'translate3d(' + Math.round(x - size / 2) + 'px,' + Math.round(y - size / 2) + 'px,0)'
    if (canvas.dataset.pose !== mode) canvas.dataset.pose = mode
    drawBao(ctx, look, {
      time: now / 1000,
      mode,
      phase,
      face,
      roll,
      progress: clamp(
        mode === 'stretch' && !action ? (age - 8500) / 1600 : (now - start) / (duration || 1),
        0,
        1,
      ),
      tilt: moving ? clamp(dy / 450, -0.21, 0.21) : 0,
      gaze: clamp((lastY - y) / size, -1, 1),
    })
    if (reduced.matches || age > 30000) return
    if (moving || (action && action !== 'hold')) queue()
    else timer = setTimeout(queue, mode === 'sleep' ? 170 : 55)
  }
  function leave(e) {
    if (!e.relatedTarget && e.pointerType === 'mouse') hide()
  }
  const events = {
    pointermove: point,
    pointerdown: press,
    pointerup: release,
    pointercancel: hide,
    pointerout: leave,
    wheel,
    blur: (e) => {
      if (e.target === window) hide()
    },
    resize: hide,
  }
  for (const [name, fn] of Object.entries(events))
    window.addEventListener(name, fn, { capture: true, passive: true })
  document.addEventListener('visibilitychange', hide)
  return () => {
    hide()
    for (const [name, fn] of Object.entries(events)) window.removeEventListener(name, fn, true)
    document.removeEventListener('visibilitychange', hide)
  }
}
