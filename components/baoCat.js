// A tiny orthographic depth buffer for BAO. Coordinates are in cat units,
// +X right, +Y towards the viewer, +Z up. The cursor is a separate DOM layer.
const W = 192,
  S = W / 96,
  N = W * W
const clamp = (v, min, max) => Math.min(max, Math.max(min, v))
const mix = (x, y, k) => x + (y - x) * k
const { sin, cos, sqrt, PI } = Math
const rigs = new WeakMap()
function surface(ctx, look) {
  const layer = document.createElement('canvas')
  layer.width = layer.height = W
  const pen = layer.getContext('2d'),
    pixels = pen.createImageData(W, W)
  const depth = new Float32Array(N),
    pigment = new Uint8Array(N),
    group = new Uint8Array(N)
  const palette = [
    look.fur,
    look.mark,
    '#efe6d6',
    '#7f5660',
    look.eyes,
    '#090810',
    '#ffffff',
    look.collar,
    '#ecb649',
    '#aa7573',
  ].map((s) => {
    let n = parseInt(s.slice(1), 16)
    return [n >> 16, (n >> 8) & 255, n & 255]
  })
  // Build one continuous coat over overlapping volumes of the same body part.
  function ball(x, y, z, r, material = 0, part = 1, aspect = 1) {
    const h = y * 0.8285 + z * 0.56
    x = (48 + x) * S
    y = (68 + y * 0.56 - z * 0.8285) * S
    r *= S
    const rr = r * r,
      rx = r * aspect,
      a = 1 / (aspect * aspect)
    const l = Math.max(1, Math.ceil(x - rx)),
      right = Math.min(W - 2, Math.floor(x + rx))
    const bottom = Math.min(W - 2, Math.floor(y + r))
    for (let j = Math.max(1, Math.ceil(y - r)); j <= bottom; j++) {
      const dy = j - y,
        row = j * W,
        w = rr - dy * dy
      for (let i = l; i <= right; i++) {
        const dx = i - x,
          disc = w - dx * dx * a
        if (disc <= 0) continue
        const k = row + i,
          d = h + sqrt(disc) / S,
          old = depth[k],
          delta = d - old
        const blend = part === group[k] && part < 10 ? Math.max(0, 1.5 - Math.abs(delta)) : 0
        if (delta > 0) {
          depth[k] = d + (blend * blend) / 6
          pigment[k] = material
          group[k] = part
        } else if (blend > 0) depth[k] += (blend * blend) / 6
      }
    }
  }
  function shade() {
    const buf = pixels.data
    for (let k = W + 1; k < N - W - 1; k++) {
      const h = depth[k],
        i = k * 4
      if (h <= -99) {
        buf[i + 3] = 0
        continue
      }
      const m = pigment[k],
        c = palette[m]
      const dx = clamp(depth[k - 1] - depth[k + 1], -5, 5)
      const dy = clamp(depth[k - W] - depth[k + W], -5, 5)
      const f = 1 / sqrt(dx * dx + dy * dy + 1)
      const key = clamp((0.58 - 0.4 * dx - 0.69 * dy) * f, 0, 1)
      const light = m === 6 ? 1 : m === 4 ? 0.86 + 0.25 * key : m === 5 ? 0.65 : 0.53 + 0.52 * key
      const rim = m >= 4 ? 0 : Math.pow(1 - f, 3) * 15
      const gleam = m >= 4 ? 0 : Math.pow(key, 5) * 17
      buf[i] = c[0] * light + rim + gleam * 0.88
      buf[i + 1] = c[1] * light + rim + gleam * 0.92
      buf[i + 2] = c[2] * light + rim * 1.15 + gleam
      buf[i + 3] = 255
    }
    pen.putImageData(pixels, 0, 0)
    // Outline only the silhouette, never the individual joints.
    ctx.save()
    ctx.globalCompositeOperation = 'source-over'
    for (let i = 0; i < 8; i++)
      ctx.drawImage(layer, cos((i * PI) / 4) * 1.65, sin((i * PI) / 4) * 1.65, 96, 96)
    ctx.globalCompositeOperation = 'source-in'
    ctx.fillStyle = 'rgba(255,253,248,.96)'
    ctx.fillRect(0, 0, 96, 96)
    ctx.globalCompositeOperation = 'source-over'
    ctx.drawImage(layer, 0, 0, 96, 96)
    ctx.restore()
  }
  return {
    look,
    ball,
    shade,
    clear() {
      depth.fill(-100)
      group.fill(0)
    },
  }
}

export function drawBao(
  ctx,
  look,
  {
    time: t,
    mode = 'sit',
    phase = 0,
    progress: p = 0,
    yaw = 0.56,
    gait = mode === 'run' ? 1 : 0,
    reach,
    roll = 1,
    headYaw = yaw,
    rest = mode === 'sleep' ? 1 : 0,
    tailLag = 0,
    blink = false,
  },
) {
  let rig = rigs.get(ctx)
  if (!rig || rig.look !== look) {
    rig = surface(ctx, look)
    rigs.set(ctx, rig)
  }
  rig.clear()
  const { ball, shade } = rig
  const wave = sin(PI * p),
    smooth = p * p * (3 - 2 * p)
  const reachAmt =
    mode === 'hold' ? 1 : mode === 'swat' ? Math.min(1, Math.max(0, Math.min(p * 6, (1 - p) * 1.6))) : 0
  const other = mode === 'other' ? wave : 0
  const groom = mode === 'wash' ? wave : 0,
    stretch = mode === 'stretch' ? wave : 0
  const curl = mode === 'roll' ? Math.min(1, wave * 2.5) : rest
  const happy = mode === 'purr',
    dizzy = mode === 'dizzy'
  const flop = dizzy ? Math.min(1, wave * 2.1) : 0
  const tumble = mode === 'roll' ? 2 * PI * smooth * roll : flop * 2.03
  const sy = sin(yaw),
    cy = cos(yaw),
    ct = cos(tumble),
    st = sin(tumble)
  const spring = mode === 'pounce' ? wave : 0
  const bob = (1 - curl) * (gait * 1.7 * Math.abs(sin(phase)) + 0.65 * sin(t * 3.3) + spring * 6)
  const down = Math.max(curl, stretch * 0.78, flop * 0.4)
  const centerZ = 14 + 5 * flop
  function world(x, y, z, r, m, g, a) {
    const u = x * ct + (z - centerZ) * st,
      v = (z - centerZ) * ct - x * st + centerZ
    ball(u, y, v, r, m, g, a)
  }
  function local(x, y, z, r, m = 0, g = 1, a = 1) {
    world(x * cy + y * sy, y * cy - x * sy, z, r, m, g, a)
  }
  function chain(from, to, ra, rb, mat, group, n = 6) {
    for (let i = 0; i <= n; i++) {
      const k = i / n
      local(
        mix(from[0], to[0], k),
        mix(from[1], to[1], k),
        mix(from[2], to[2], k),
        mix(ra, rb, k),
        mat,
        group,
      )
    }
  }
  const tailSide = -Math.tanh(4 * sy)
  const pace = gait * (1 - curl)
  const hipY = -6 - 5 * pace - 3 * stretch,
    hipZ = 12 + pace * 5 + stretch * 5 - curl * 3 + bob
  const chestY = 3 + 3 * pace + 4 * stretch,
    chestZ = 24 - pace * 6 - down * 14 - reachAmt * 4 + bob
  // Tail rises during a run, then settles in a curve around the hind feet.
  const lift = clamp(pace + spring + happy * 0.65 + other * 0.8, 0, 1)
  for (let i = 0; i <= 24; i++) {
    const k = i / 24,
      arc = k * PI
    const x =
      tailSide * (20 * sin(arc * 0.69) + k * 4 * sin(t * 2.6 - arc)) * (1 - lift * 0.83) + tailLag * k * k
    const y = hipY - k * (13 + lift * 9) + k * k * k * (23 - 11 * lift)
    const z = mix(
      mix(hipZ, 3.8, Math.min(k * 2, 1)) + k ** 5 * (3 + 2 * sin(t * 3)),
      hipZ + k * 24 + 4 * sin(arc) + k ** 4 * 3 * sin(t * 5),
      lift,
    )
    local(x, y, z, 4.3 - 1.75 * k, look.pattern === 'tabby' && i % 7 < 3 ? 1 : 0, 6)
  }
  chain([0, hipY, hipZ], [0, chestY, chestZ], 12.5, 10.4, 0, 1, 8)
  if (look.pattern === 'socks' || look.pattern === 'patch') local(0, chestY + 4, chestZ - 2, 7.8, 2, 1)
  for (const side of [-1, 1]) {
    local(side * 7, hipY, hipZ - 2.4, 7.2, 0, 1)
    for (const front of [false, true]) {
      const group = (front ? 4 : 2) + (side === 1 ? 1 : 0)
      const step = phase + (front ? 0 : PI) + (side > 0 ? PI : 0)
      const swing = pace * sin(step),
        up = pace * Math.max(0, cos(step))
      let x = side * (front ? 5.2 : 8),
        y = (front ? 10 : hipY + 5) + 8 * swing,
        z = 3.7 + 5.3 * up
      const root = [x, front ? chestY : hipY, front ? chestZ - 3 : hipZ]
      const raised = front && (side === (sy < 0 ? -1 : 1) ? reachAmt : other)
      if (front) {
        y += stretch * 9 + spring * 6
        z += spring * 4
        if (side === 1) {
          x += groom * 4
          y += groom * 6
          z += groom * (17 + 2 * sin(t * 13))
        }
        if (raised) {
          const aim = reach || { x: side * 16, y: 9 }
          const targetX = aim.x * cy - (aim.y / 0.56) * sy
          const targetY = aim.x * sy + (aim.y / 0.56) * cy
          const weight = mode === 'hold' ? 0.93 : 0.97
          x = mix(x, clamp(targetX, -22, 22) * weight, raised)
          y = mix(y, clamp(targetY, 5, 28) * weight, raised)
          z = mix(z, 2.5, raised) + sin(raised * PI) * 6
        }
      }
      y = mix(y, front ? 11 : -2, curl)
      z = mix(z, 4, curl)
      const knee = [x, mix(root[1], y, 0.42) + (front ? -1 : 2), mix(root[2], z, 0.56) + up * 2]
      chain(root, knee, 4.7, 3.5, 0, group, 4)
      chain(knee, [x, y, z], 3.5, 3.7, 0, group, 5)
      local(x, y + 0.65, z, 3.95, look.pattern === 'socks' ? 2 : 0, group, 1.07)
    }
  }
  const hx = sideways(t, mode) * wave
  const hy = chestY + 3 + pace * 2 + reachAmt * 3
  const hz = chestZ + 13 - pace * 3 - down * 9 + reachAmt * -1 + groom * sin(t * 10) * 1.2
  if (look.collar !== 'none') {
    for (let i = 0; i < 22; i++)
      local(9 * cos((i * PI) / 11), chestY + 1 + 9 * sin((i * PI) / 11), chestZ + 2, 1.7, 7, 7)
    local(0, chestY + 11, chestZ, 2.6, 8, 7)
  }
  const angle = clamp(headYaw, -0.91, 0.91),
    sa = sin(angle),
    ca = cos(angle)
  const lean = 0.075 * sin(t * 2.1) + 0.09 * sy + 0.11 * sin(phase) * pace + groom * 0.16 * sin(t * 10)
  const pitch = 0.32 - 0.21 * reachAmt + 0.1 * stretch + 0.035 * pace - 0.25 * rest
  function head(x, y, z, r, m = 0, part = 8, a = 1) {
    const u = x * cos(lean) + z * sin(lean),
      v = z * cos(lean) - x * sin(lean)
    const forward = y * cos(pitch) - v * sin(pitch)
    world(
      hx * cy + hy * sy + u * ca + forward * sa,
      hy * cy - hx * sy + forward * ca - u * sa,
      hz + v * cos(pitch) + y * sin(pitch),
      r,
      m,
      part,
      a,
    )
  }
  head(0, 0, 0, 14.3, 0, 8, 1.05)
  for (const side of [-1, 1]) {
    head(side * 5, 3, -2, 9.9, look.pattern === 'patch' && side < 0 ? 1 : 0)
    const ear = side === 1 && t % 3.9 < 0.23 ? sin((PI * (t % 3.9)) / 0.23) : 0
    for (let j = 0; j <= 10; j++) {
      const k = j / 10,
        x = side * (8 + 4.1 * k + ear * k * 2.3)
      const z = 7 + k * (13 - 4 * ear - 3 * reachAmt)
      const mat = look.pattern === 'patch' && side < 0 ? 1 : 0
      head(x, -1, z, 6.4 - 5.3 * k, mat)
      if (j > 3 && j < 10) head(x, 3.9 - 4 * k, z - 0.3, 3.5 - 3.15 * k, 3, 9)
    }
    if (look.pattern === 'tabby') {
      for (let j = 0; j < 5; j++) head(side * (4 + j * 0.45), 8 + j * 0.85, 10 - j * 1.3, 1.65, 1, 9)
    }
  }
  const squint = blink || rest > 0.5 || groom > 0.3 || happy || t % 4.6 < 0.095
  for (const side of [-1, 1]) {
    const x = side * 6.35
    if (squint) {
      for (let j = -5; j <= 5; j++) {
        const d = j / 5
        head(x + d * 3.4, 13.45 - side * d * 1.7, -1 + (happy ? 1 : -1) * (1 - d * d) * 1.35, 0.62, 4, 10)
      }
    } else {
      head(x, 12.75, 0.25, 5.35, 4, 10)
      head(x - 0.12 * sy, 14.15, 0.57, 4.56, 5, 11)
      head(x - 1.5, 18.05, 2.5, 1.15, 6, 12)
      if (dizzy) head(x + 1.5 * sin(t * 17), 18.1, 1.4 * cos(t * 17), 1, 4, 13)
    }
  }
  head(0, 14, -3.8, 1.1, 9, 13, 1.36)
  ctx.save()
  ctx.scale(ctx.canvas.width / 96, ctx.canvas.height / 96)
  ctx.clearRect(0, 0, 96, 96)
  shade()
  ctx.globalCompositeOperation = 'destination-over'
  const shadow = ctx.createRadialGradient(0, 0, 1, 0, 0, 22)
  shadow.addColorStop(0, '#0e0b1866')
  shadow.addColorStop(1, '#18132400')
  ctx.save()
  ctx.translate(48, 70)
  ctx.scale(1.03, 0.28)
  ctx.fillStyle = shadow
  ctx.fillRect(-23, -23, 46, 46)
  ctx.restore()
  if (mode === 'sleep' || happy || dizzy) {
    ctx.globalCompositeOperation = 'source-over'
    ctx.font = 'bold 13px system-ui'
    ctx.fillStyle = happy ? '#dc765b' : dizzy ? '#e2a12b' : '#857b97'
    ctx.fillText(happy ? '♥' : dizzy ? '✦ ✧' : 'z Z', 30, mode === 'sleep' ? 34 : 11 + 2 * sin(t * 7))
  }
  ctx.restore()
}
function sideways(t, mode) {
  return mode === 'purr' ? 1.15 * sin(t * 22) : 0
}
