// Motor de los efectos de temporada (Javier, 24-dic-2026). Dibuja en un <canvas> que va detrás del texto de la
// bienvenida. Sin librerías. Se detiene al cambiar de pestaña y al salir de Inicio.
import type { IdTemporada } from './temporadas'

interface Particula {
  x: number
  y: number
  r: number
  v: number
  a: number
  f: number
  z: number // capa: 0 fondo, 1 media, 2 frente
  p: number // cuánto le afecta el viento
  vx: number
  vy: number
  g: number // giro (pétalos)
  w: number // velocidad de giro
  c: string
  l: number // vida (s)
  m: number // edad (s)
  tx: number
  ty: number
  sx: number
  sy: number
  cohete: boolean
}

const R = (a: number, b: number) => a + Math.random() * (b - a)
const base = (): Particula => ({
  x: 0,
  y: 0,
  r: 1,
  v: 0,
  a: 1,
  f: R(0, 6.28),
  z: 0,
  p: 1,
  vx: 0,
  vy: 0,
  g: 0,
  w: 0,
  c: '#fff',
  l: 1,
  m: 0,
  tx: 0,
  ty: 0,
  sx: 0,
  sy: 0,
  cohete: false,
})

export function iniciarEfecto(
  lienzo: HTMLCanvasElement,
  cont: HTMLElement,
  id: IdTemporada,
): () => void {
  const cx = lienzo.getContext('2d')
  if (!cx) return () => {}
  let W = 0
  let H = 0
  let vivo = true
  let t0 = 0
  let raf = 0
  let mx = -999
  let my = -999
  let pmx = -999
  let P: Particula[] = []
  let extra: Particula[] = []
  let chispas: Particula[] = []
  let pila = new Float32Array(1)
  let rafaga = 0
  let rObj = 0
  let rSig = 9
  let rFin = 0
  let fase = 0
  let sig = 0
  let bruja = { x: -80, v: 0, esp: R(2, 5) }
  const fuente = getComputedStyle(cont).fontFamily || 'sans-serif'

  const copo = (ini: boolean): Particula => {
    const q = Math.random()
    const z = q < 0.55 ? 0 : q < 0.92 ? 1 : 2
    const m = W < 700 ? 1.3 : 1
    const c = base()
    if (z === 0) Object.assign(c, { r: R(0.6, 1.3) * m, v: R(7, 14), a: R(0.3, 0.5), p: 0.4 })
    else if (z === 1)
      Object.assign(c, { r: R(1.3, 2.4) * m, v: R(15, 27), a: R(0.65, 0.85), p: 0.8 })
    else Object.assign(c, { r: R(2.8, 4.6) * m, v: R(32, 48), a: 0.9, p: 1.5 })
    return Object.assign(c, { z, x: R(0, W), y: ini ? R(0, H) : -8 })
  }
  const petalo = (ini: boolean, cols: string[]): Particula =>
    Object.assign(base(), {
      x: R(0, W),
      y: ini ? R(0, H) : -10,
      v: R(14, 26),
      r: R(3, 6) * (W < 700 ? 1.2 : 1),
      g: R(0, 6.28),
      w: R(-1.5, 1.5),
      c: cols[Math.floor(Math.random() * cols.length)],
      a: R(0.55, 0.85),
    })
  const murcielago = (ini: boolean): Particula =>
    Object.assign(base(), {
      x: ini ? R(0, W) : Math.random() < 0.5 ? -20 : W + 20,
      y: R(H * 0.12, H * 0.75),
      vx: (Math.random() < 0.5 ? -1 : 1) * R(22, 40),
      r: R(1.1, 1.7) * (W < 700 ? 1.1 : 1),
      g: R(0, 6.28),
    })

  // Puntos de un casco de seguridad (domo, ala y dos costillas), tomados de un dibujo fuera de pantalla
  function casco(): [number, number][] {
    const o = document.createElement('canvas')
    const w = Math.round(Math.min(W * 0.34, 330))
    const h = Math.round(H * 0.9)
    if (w < 10 || h < 10) return []
    o.width = w
    o.height = h
    const g = o.getContext('2d')
    if (!g) return []
    const cxh = w / 2
    const bas = h * 0.78
    const rr = Math.min(w * 0.36, h * 0.5)
    g.fillStyle = '#000'
    g.beginPath()
    g.arc(cxh, bas, rr, Math.PI, 0)
    g.lineTo(cxh + rr * 1.32, bas)
    g.lineTo(cxh + rr * 1.32, bas + h * 0.1)
    g.lineTo(cxh - rr * 1.32, bas + h * 0.1)
    g.lineTo(cxh - rr * 1.32, bas)
    g.closePath()
    g.fill()
    g.globalCompositeOperation = 'destination-out'
    g.fillRect(cxh - rr * 0.42, bas - rr * 0.93, 2, rr * 0.9)
    g.fillRect(cxh + rr * 0.42, bas - rr * 0.93, 2, rr * 0.9)
    const d = g.getImageData(0, 0, w, h).data
    const out: [number, number][] = []
    const paso = W < 700 ? 4 : 3
    const ox = W * 0.6 - w / 2
    const oy = H * 0.02
    for (let y = 0; y < h; y += paso)
      for (let x = 0; x < w; x += paso)
        if ((d[(y * w + x) * 4 + 3] ?? 0) > 128) out.push([ox + x, oy + y])
    return out
  }

  function preparar() {
    const n = Math.round(Math.min(119, W / 9.6))
    P = []
    extra = []
    chispas = []
    pila = new Float32Array(Math.ceil(W / 3) + 1)
    fase = 0
    sig = 0
    if (id === 'navidad') P = Array.from({ length: n }, () => copo(true))
    if (id === 'anonuevo') P = Array.from({ length: Math.round(n * 0.6) }, () => copo(true))
    if (id === 'madres')
      P = Array.from({ length: Math.round(n * 0.35) }, () =>
        petalo(true, ['#fbd3e0', '#ffffff', '#f6b8cc']),
      )
    if (id === 'muertos') {
      P = Array.from({ length: Math.round(n * 0.3) }, () =>
        petalo(true, ['#f7a400', '#ff8c00', '#ffb733']),
      )
      const cols = ['#e4007c', '#f39200', '#ffd400', '#7b2cbf', '#00a650', '#ff4f9a']
      const k = Math.max(8, Math.round(W / 44))
      extra = Array.from({ length: k }, (_, i) =>
        Object.assign(base(), { x: ((i + 0.5) * W) / k, c: cols[i % cols.length] }),
      )
    }
    if (id === 'maestro')
      P = Array.from({ length: Math.round(n * 0.45) }, () =>
        Object.assign(base(), {
          x: R(0, W),
          y: R(0, H),
          vx: R(-4, 4),
          vy: R(-6, -2),
          r: R(0.8, 2),
        }),
      )
    if (id === 'seguridad')
      P = casco().map(([tx, ty]) =>
        Object.assign(base(), {
          x: R(0, W),
          y: R(0, H),
          tx,
          ty,
          sx: R(0, W),
          sy: R(0, H),
          r: R(0.9, 1.6),
        }),
      )
    if (id === 'halloween') {
      P = Array.from({ length: W < 700 ? 4 : 7 }, () => murcielago(true))
      bruja = { x: -80, v: 0, esp: R(2, 5) }
    }
  }

  function medir() {
    const r = cont.getBoundingClientRect()
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    W = r.width
    H = r.height
    lienzo.width = Math.round(W * dpr)
    lienzo.height = Math.round(H * dpr)
    cx!.setTransform(dpr, 0, 0, dpr, 0, 0)
    preparar()
  }

  // ---------- Navidad y Año nuevo: nieve en tres capas, ráfagas, acumulación abajo y barrido con el puntero
  function nieve(dt: number, t: number) {
    const c2 = cx!
    rSig -= dt
    if (rSig <= 0) {
      rObj = (Math.random() < 0.5 ? -1 : 1) * R(45, 80)
      rSig = R(9, 16)
      rFin = 1.8
    }
    if (rFin > 0) {
      rFin -= dt
      if (rFin <= 0) rObj = 0
    }
    rafaga += (rObj - rafaga) * Math.min(1, dt * (rObj ? 1.4 : 0.6))
    const vx = Math.sin(t / 4000) * 8 + rafaga
    for (const c of P) {
      c.f += dt
      c.y += c.v * dt + Math.abs(rafaga) * 0.08 * c.p * dt
      c.x += (vx * c.p + Math.sin(c.f * 1.3) * 6) * dt
      const dx = c.x - mx
      const dy = c.y - my
      const d = dx * dx + dy * dy
      if (d < 1600) {
        const k = ((1600 - d) / 1600) * 120 * dt
        c.x += dx > 0 ? k : -k
        c.y += dy > 0 ? k * 0.4 : -k * 0.4
      }
      if (c.x < 0) c.x += W
      if (c.x > W) c.x -= W
      const pi = Math.floor(c.x / 3)
      if (c.y >= H - (pila[pi] ?? 0)) {
        pila[pi] = Math.min(Math.min(16, H * 0.14), (pila[pi] ?? 0) + c.r * 3.2)
        Object.assign(c, copo(false))
        continue
      }
      c2.globalAlpha = c.a
      c2.fillStyle = '#fff'
      if (c.z === 2) {
        c2.shadowColor = 'rgba(255,255,255,.8)'
        c2.shadowBlur = 4
      }
      c2.beginPath()
      c2.arc(c.x, c.y, c.r, 0, 6.283)
      c2.fill()
      if (c.z === 2) c2.shadowBlur = 0
    }
    c2.globalAlpha = 1
    if (mx > -999) {
      const dir = mx - pmx
      for (let i = 0; i < pila.length; i++) {
        const x = i * 3
        const h = pila[i] ?? 0
        if (Math.abs(x - mx) < 22 && Math.abs(H - h - my) < 26 && h > 0.5) {
          pila[i] = h * 0.5
          if (chispas.length < 220)
            for (let n = 0; n < 2; n++)
              chispas.push(
                Object.assign(base(), {
                  x,
                  y: H - h * 0.5,
                  vx: (dir || 1) * R(20, 80) * (Math.random() < 0.2 ? -1 : 1),
                  vy: R(-90, -30),
                  l: R(0.6, 1.2),
                }),
              )
        }
      }
    }
    for (let i = 1; i < pila.length - 1; i++)
      pila[i] = pila[i]! * 0.9 + (pila[i - 1]! + pila[i + 1]!) * 0.05
    c2.fillStyle = '#fff'
    c2.beginPath()
    c2.moveTo(0, H)
    c2.lineTo(0, H - (pila[0] ?? 0))
    for (let i = 1; i < pila.length - 1; i++) {
      const x = i * 3
      const y = H - pila[i]!
      c2.quadraticCurveTo(x, y, x + 1.5, (y + H - pila[i + 1]!) / 2)
    }
    c2.lineTo(W, H)
    c2.closePath()
    c2.globalAlpha = 0.95
    c2.fill()
    for (let i = chispas.length - 1; i >= 0; i--) {
      const s = chispas[i]!
      s.vy += 60 * dt
      s.x += s.vx * dt
      s.y += s.vy * dt
      s.l -= dt
      if (s.l <= 0) {
        chispas.splice(i, 1)
        continue
      }
      c2.globalAlpha = s.l
      c2.beginPath()
      c2.arc(s.x, s.y, 1.3, 0, 6.283)
      c2.fill()
    }
    c2.globalAlpha = 1
  }

  function dorados(dt: number) {
    const c2 = cx!
    if (extra.length < 26 && Math.random() < dt * 7)
      extra.push(Object.assign(base(), { x: R(0, W), y: H + 4, v: R(14, 30), l: R(2.5, 4.5) }))
    for (let i = extra.length - 1; i >= 0; i--) {
      const s = extra[i]!
      s.m += dt
      s.y -= s.v * dt
      s.x += Math.sin(s.m * 2 + s.f) * 8 * dt
      if (s.m > s.l) {
        extra.splice(i, 1)
        continue
      }
      const a = Math.max(0, Math.sin((s.m / s.l) * Math.PI) * (0.6 + 0.4 * Math.sin(s.m * 9 + s.f)))
      c2.globalAlpha = a
      c2.fillStyle = '#f5d77a'
      c2.beginPath()
      c2.arc(s.x, s.y, 1.6, 0, 6.283)
      c2.fill()
      c2.globalAlpha = a * 0.5
      c2.fillRect(s.x - 4, s.y - 0.4, 8, 0.8)
      c2.fillRect(s.x - 0.4, s.y - 4, 0.8, 8)
    }
    c2.globalAlpha = 1
  }

  function bandera(t: number) {
    const c2 = cx!
    const cols = ['#006847', '#ffffff', '#ce1126']
    // En bienvenidas bajas (laptops) la franja se adelgaza para no cruzar la fecha
    const hh = Math.max(2.5, Math.min(5, H * 0.035))
    const amp = Math.min(4, H * 0.03)
    const y0 = H - 3 * hh - amp - 1
    c2.globalAlpha = 0.9
    for (let b = 0; b < 3; b++) {
      c2.fillStyle = cols[b]!
      c2.beginPath()
      for (let x = 0; x <= W; x += 6) {
        const y = y0 + b * hh + Math.sin(x / 90 - t / 900) * amp
        if (x) c2.lineTo(x, y)
        else c2.moveTo(x, y)
      }
      for (let x = Math.floor(W / 6) * 6; x >= 0; x -= 6)
        c2.lineTo(x, y0 + (b + 1) * hh + Math.sin(x / 90 - t / 900) * amp)
      c2.closePath()
      c2.fill()
    }
    c2.globalAlpha = 1
  }

  function seguridad(dt: number) {
    const c2 = cx!
    const antes = fase % 11
    fase += dt
    const f = fase % 11
    if (f < antes)
      for (const p of P) {
        p.sx = R(0, W)
        p.sy = R(0, H)
      }
    const k = f < 1.5 ? 0 : f < 4 ? (f - 1.5) / 2.5 : f < 8 ? 1 : f < 10.5 ? 1 - (f - 8) / 2.5 : 0
    const e = k * k * (3 - 2 * k)
    c2.fillStyle = '#fff'
    for (const p of P) {
      const x = p.sx + (p.tx - p.sx) * e + Math.sin(fase + p.tx) * (1 - e) * 6
      const y = p.sy + (p.ty - p.sy) * e + Math.cos(fase * 0.8 + p.ty) * (1 - e) * 6
      c2.globalAlpha = 0.25 + 0.45 * e
      c2.beginPath()
      c2.arc(x, y, p.r, 0, 6.283)
      c2.fill()
    }
    c2.globalAlpha = 1
  }

  function petalos(dt: number) {
    const c2 = cx!
    for (const p of P) {
      p.f += dt
      p.g += p.w * dt
      p.y += p.v * dt
      p.x += Math.sin(p.f * 1.1) * 14 * dt
      if (p.y > H + 10 || p.x < -10 || p.x > W + 10) Object.assign(p, petalo(false, [p.c]))
      c2.save()
      c2.translate(p.x, p.y)
      c2.rotate(p.g)
      c2.scale(1, Math.abs(Math.cos(p.f * 1.7)) * 0.6 + 0.4)
      c2.globalAlpha = p.a
      c2.fillStyle = p.c
      c2.beginPath()
      c2.ellipse(0, 0, p.r, p.r * 0.55, 0, 0, 6.283)
      c2.fill()
      c2.restore()
    }
    c2.globalAlpha = 1
  }

  function maestro(dt: number) {
    const c2 = cx!
    c2.save()
    c2.globalAlpha = 0.14
    c2.fillStyle = '#fff'
    c2.font = `700 ${Math.round(Math.min(H * 0.3, 36))}px ${fuente}`
    c2.textAlign = 'right'
    c2.textBaseline = 'middle'
    if (W >= 700) c2.fillText('Gracias, instructores', W * 0.7, H * 0.5)
    c2.restore()
    for (const p of P) {
      p.f += dt
      p.x += p.vx * dt
      p.y += p.vy * dt
      if (p.y < -5) {
        p.y = H + 5
        p.x = R(0, W)
      }
      c2.globalAlpha = Math.max(0, 0.35 + 0.45 * Math.sin(p.f * 2.2))
      c2.fillStyle = '#fff'
      c2.beginPath()
      c2.arc(p.x, p.y, p.r, 0, 6.283)
      c2.fill()
    }
    c2.globalAlpha = 1
  }

  function patrias(dt: number) {
    const c2 = cx!
    const cols = ['#35d07f', '#ffffff', '#ff4d5e']
    sig -= dt
    if (sig <= 0 && extra.filter((c) => c.cohete).length < 2) {
      sig = R(1.4, 2.2)
      extra.push(
        Object.assign(base(), {
          cohete: true,
          x: R(W * 0.55, W * 0.95),
          y: H,
          vy: -R(H * 1.1, H * 1.5),
          ty: R(H * 0.18, H * 0.45),
        }),
      )
    }
    for (let i = extra.length - 1; i >= 0; i--) {
      const c = extra[i]!
      if (c.cohete) {
        c.y += c.vy * dt
        c2.globalAlpha = 0.7
        c2.fillStyle = '#fff'
        c2.fillRect(c.x - 0.6, c.y, 1.2, 6)
        if (c.y <= c.ty) {
          extra.splice(i, 1)
          const col = cols[Math.floor(Math.random() * 3)]!
          for (let k = 0; k < 48; k++) {
            const an = (k / 48) * 6.283 + R(-0.05, 0.05)
            const v = R(34, 60)
            extra.push(
              Object.assign(base(), {
                x: c.x,
                y: c.y,
                vx: Math.cos(an) * v,
                vy: Math.sin(an) * v,
                l: R(1.8, 2.6),
                c: col,
              }),
            )
          }
        }
        continue
      }
      c.m += dt
      c.vy += 18 * dt
      c.vx *= 0.985
      c.vy *= 0.985
      c.x += c.vx * dt
      c.y += c.vy * dt
      if (c.m > c.l) {
        extra.splice(i, 1)
        continue
      }
      c2.globalAlpha = 1 - c.m / c.l
      c2.fillStyle = c.c
      c2.shadowColor = c.c
      c2.shadowBlur = 5
      c2.beginPath()
      c2.arc(c.x, c.y, 2, 0, 6.283)
      c2.fill()
      c2.shadowBlur = 0
    }
    c2.globalAlpha = 1
  }

  function siluetaMurcielago(x: number, y: number, s: number, al: number) {
    const c2 = cx!
    const k = Math.sin(al)
    c2.save()
    c2.translate(x, y)
    c2.scale(s, s)
    c2.beginPath()
    c2.moveTo(0, 0)
    c2.quadraticCurveTo(-6, -6 * k - 2, -14, -8 * k)
    c2.quadraticCurveTo(-10, -2 * k + 1, -8, 2)
    c2.quadraticCurveTo(-4, 0, -2, 3)
    c2.lineTo(0, 1.5)
    c2.lineTo(2, 3)
    c2.quadraticCurveTo(4, 0, 8, 2)
    c2.quadraticCurveTo(10, -2 * k + 1, 14, -8 * k)
    c2.quadraticCurveTo(6, -6 * k - 2, 0, 0)
    c2.fill()
    c2.beginPath()
    c2.arc(0, 0, 2.2, 0, 6.283)
    c2.fill()
    c2.restore()
  }

  function siluetaBruja(x: number, y: number) {
    const c2 = cx!
    c2.save()
    c2.translate(x, y)
    c2.strokeStyle = c2.fillStyle
    c2.lineWidth = 2
    c2.beginPath()
    c2.moveTo(-34, 6)
    c2.lineTo(26, 0)
    c2.stroke()
    const poli = (pts: number[]) => {
      c2.beginPath()
      c2.moveTo(pts[0]!, pts[1]!)
      for (let i = 2; i < pts.length; i += 2) c2.lineTo(pts[i]!, pts[i + 1]!)
      c2.closePath()
      c2.fill()
    }
    poli([-34, 6, -46, 1, -47, 8, -45, 13]) // escoba
    c2.beginPath()
    c2.moveTo(-10, 4)
    c2.quadraticCurveTo(-6, -10, 2, -12)
    c2.lineTo(8, -11)
    c2.quadraticCurveTo(10, -2, 6, 3)
    c2.closePath()
    c2.fill()
    c2.beginPath()
    c2.arc(6, -15, 3.6, 0, 6.283)
    c2.fill()
    poli([-1, -17, 14, -17, 4, -31]) // sombrero
    poli([-2, 4, -8, 10, -4, 10]) // capa
    c2.restore()
  }

  function halloween(dt: number) {
    const c2 = cx!
    const lx = W * 0.84
    const ly = H * 0.38
    const lr = Math.min(H * 0.32, 40)
    const gr = c2.createRadialGradient(lx, ly, lr * 0.6, lx, ly, lr * 1.8)
    gr.addColorStop(0, 'rgba(255,244,214,.10)')
    gr.addColorStop(1, 'rgba(255,244,214,0)')
    c2.fillStyle = gr
    c2.beginPath()
    c2.arc(lx, ly, lr * 1.8, 0, 6.283)
    c2.fill()
    c2.globalAlpha = 0.22
    c2.fillStyle = '#fff4d6'
    c2.beginPath()
    c2.arc(lx, ly, lr, 0, 6.283)
    c2.fill()
    c2.fillStyle = '#10163f'
    if (bruja.v === 0) {
      bruja.esp -= dt
      if (bruja.esp <= 0) {
        bruja.v = R(60, 80)
        bruja.x = -60
      }
    } else {
      bruja.x += bruja.v * dt
      c2.globalAlpha = 0.6
      siluetaBruja(bruja.x, H * 0.62 + Math.sin(bruja.x / 60) * 6 - (bruja.x / W) * H * 0.4)
      if (bruja.x > W + 60) bruja = { x: -80, v: 0, esp: R(10, 16) }
    }
    c2.globalAlpha = 0.55
    for (const m of P) {
      m.f += dt
      m.x += m.vx * dt
      m.y += Math.sin(m.f * 2 + m.g) * 14 * dt
      if (m.x < -30 || m.x > W + 30) Object.assign(m, murcielago(false))
      siluetaMurcielago(m.x, m.y, m.r, m.f * 14 + m.g)
    }
    c2.globalAlpha = 1
  }

  function muertos(dt: number) {
    const c2 = cx!
    c2.strokeStyle = 'rgba(255,255,255,.5)'
    c2.lineWidth = 1
    c2.beginPath()
    c2.moveTo(0, 3)
    for (let x = 0; x <= W; x += 10) c2.lineTo(x, 3 + Math.sin((x / W) * Math.PI) * 2)
    c2.stroke()
    const h = Math.max(9, Math.min(17, H * 0.13))
    const w = Math.min(h * 1.3, (W / Math.max(1, extra.length)) * 0.7)
    for (const b of extra) {
      b.f += dt
      const yb = 3 + Math.sin((b.x / W) * Math.PI) * 2
      c2.save()
      c2.translate(b.x, yb)
      c2.transform(1, 0, Math.sin(b.f * 1.3) * 0.08, 1, 0, 0)
      c2.globalAlpha = 0.72
      c2.fillStyle = b.c
      c2.beginPath()
      c2.moveTo(-w / 2, 0)
      c2.lineTo(w / 2, 0)
      c2.lineTo(w / 2, h * 0.8)
      for (let k = 4; k >= 0; k--) c2.lineTo(-w / 2 + (k * w) / 4, h * 0.8 + (k % 2 ? h * 0.2 : 0))
      c2.closePath()
      c2.fill()
      c2.globalCompositeOperation = 'destination-out'
      for (let k = 0; k < 3; k++) {
        c2.beginPath()
        c2.arc(-w / 3 + (k * w) / 3, h * 0.28, w * 0.08, 0, 6.283)
        c2.fill()
      }
      c2.beginPath()
      c2.moveTo(0, h * 0.42)
      c2.lineTo(w * 0.12, h * 0.56)
      c2.lineTo(0, h * 0.7)
      c2.lineTo(-w * 0.12, h * 0.56)
      c2.closePath()
      c2.fill()
      c2.globalCompositeOperation = 'source-over'
      c2.restore()
    }
    c2.globalAlpha = 1
    petalos(dt)
  }

  function cuadro(t: number) {
    if (!vivo) return
    const dt = Math.min(0.05, (t - (t0 || t)) / 1000)
    t0 = t
    cx!.clearRect(0, 0, W, H)
    if (id === 'navidad') nieve(dt, t)
    else if (id === 'anonuevo') {
      nieve(dt, t)
      dorados(dt)
    } else if (id === 'bandera') bandera(t)
    else if (id === 'seguridad') seguridad(dt)
    else if (id === 'madres') petalos(dt)
    else if (id === 'maestro') maestro(dt)
    else if (id === 'patrias') patrias(dt)
    else if (id === 'halloween') halloween(dt)
    else muertos(dt)
    pmx = mx
    raf = requestAnimationFrame(cuadro)
  }

  const arrancar = () => {
    cancelAnimationFrame(raf)
    t0 = 0
    raf = requestAnimationFrame(cuadro)
  }
  const alMover = (e: PointerEvent) => {
    const r = cont.getBoundingClientRect()
    mx = e.clientX - r.left
    my = e.clientY - r.top
  }
  const alSalir = () => {
    mx = my = pmx = -999
  }
  const alCambiarPestana = () => {
    vivo = !document.hidden
    if (vivo) arrancar()
    else cancelAnimationFrame(raf)
  }
  const ro = new ResizeObserver(() => medir())
  ro.observe(cont)
  cont.addEventListener('pointermove', alMover)
  cont.addEventListener('pointerleave', alSalir)
  document.addEventListener('visibilitychange', alCambiarPestana)
  medir()
  arrancar()

  return () => {
    vivo = false
    cancelAnimationFrame(raf)
    ro.disconnect()
    cont.removeEventListener('pointermove', alMover)
    cont.removeEventListener('pointerleave', alSalir)
    document.removeEventListener('visibilitychange', alCambiarPestana)
    cx.clearRect(0, 0, lienzo.width, lienzo.height)
  }
}
