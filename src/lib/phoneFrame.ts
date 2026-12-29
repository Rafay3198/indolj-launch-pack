import { downscaled, makeCanvas, type Canvas } from './image'

/** All phone measurements are fractions of the screen width, taken from the reference mockups. */
export const SCREEN_RATIO = 2.171
const BEZEL = 0.0315
const METAL = 0.0165
export const GLASS_RATIO = SCREEN_RATIO + BEZEL * 2

export interface PhonePlacement {
  /** Centre of the phone and width of its screen, in canvas pixels. */
  cx: number
  cy: number
  screen: number
  /** Degrees; negative leans left. */
  rotate?: number
}

/** Rounded rectangle with Apple-style continuous corners. */
function squircle(ctx: CanvasRenderingContext2D, w: number, h: number, e: number) {
  const x = -w / 2, y = -h / 2, r = x + w, b = y + h, k = e * 0.36
  ctx.beginPath()
  ctx.moveTo(x + e, y)
  ctx.lineTo(r - e, y); ctx.bezierCurveTo(r - k, y, r, y + k, r, y + e)
  ctx.lineTo(r, b - e); ctx.bezierCurveTo(r, b - k, r - k, b, r - e, b)
  ctx.lineTo(x + e, b); ctx.bezierCurveTo(x + k, b, x, b - k, x, b - e)
  ctx.lineTo(x, y + e); ctx.bezierCurveTo(x, y + k, x + k, y, x + e, y)
  ctx.closePath()
}

const rad = (deg = 0) => deg * Math.PI / 180

/** Long soft shadow falling to the lower right, fading with distance. */
export function drawPhoneShadow(ctx: CanvasRenderingContext2D, p: PhonePlacement) {
  const { width, height } = ctx.canvas
  const q = Math.min(1, 320 / width) // it is blurred anyway, so build it small
  const [mask, m] = makeCanvas(width * q, height * q)
  const s = p.screen * q
  const STEPS = 48, reachX = s * 0.36, reachY = s * 0.3
  for (let i = STEPS; i >= 0; i--) {
    const t = i / STEPS
    m.save()
    m.translate(p.cx * q + reachX * t, p.cy * q + reachY * t)
    m.rotate(rad(p.rotate))
    squircle(m, s * (1.05 - 0.05 * t), s * (GLASS_RATIO - 0.05 * t), s * 0.24)
    m.globalCompositeOperation = 'destination-out'
    m.fillStyle = '#000'
    m.fill()
    m.globalCompositeOperation = 'source-over'
    m.fillStyle = `rgba(0,0,0,${0.5 * (1 - t) ** 1.25})`
    m.fill()
    m.restore()
  }
  // Canvas shadows blur in every browser (ctx.filter does not work in Safari), so draw only the shadow.
  ctx.save()
  ctx.shadowColor = '#000'
  ctx.shadowBlur = p.screen * 0.07
  ctx.shadowOffsetX = width * 2
  ctx.drawImage(mask, -width * 2, 0, width, height)
  ctx.restore()
}

export function drawPhone(ctx: CanvasRenderingContext2D, p: PhonePlacement, screen: Canvas | null, placeholder = '') {
  const s = p.screen, sh = s * SCREEN_RATIO
  const glassW = s * (1 + BEZEL * 2), glassH = s * GLASS_RATIO
  const bodyW = glassW + s * METAL * 2, bodyH = glassH + s * METAL * 2
  ctx.save()
  ctx.translate(p.cx, p.cy)
  ctx.rotate(rad(p.rotate))

  // Side buttons: [side, top, bottom] measured from the top of the screen.
  for (const [side, top, bottom] of [[-1, 0.387, 0.472], [-1, 0.551, 0.722], [-1, 0.77, 0.94], [1, 0.672, 0.938]]) {
    const w = s * 0.024, x = side * (bodyW / 2 + s * 0.009) - (side > 0 ? w : 0), y = -sh / 2 + top * s
    const g = ctx.createLinearGradient(x, 0, x + w, 0)
    g.addColorStop(side < 0 ? 0 : 1, '#2b2633'); g.addColorStop(side < 0 ? 0.3 : 0.7, '#8d879b'); g.addColorStop(side < 0 ? 1 : 0, '#37313f')
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.roundRect(x, y, w, (bottom - top) * s, s * 0.004)
    ctx.fill()
  }

  // Metal band, built from nested outlines: dark rim, bright edge, purple-grey band.
  for (const [inset, color] of [[0, '#1d1a22'], [0.0025, '#a9a7a8'], [0.0075, '#4a4358'], [0.0135, '#17151b']] as const) {
    squircle(ctx, bodyW - inset * s * 2, bodyH - inset * s * 2, s * (0.235 - inset))
    ctx.fillStyle = color
    ctx.fill()
  }
  // Antenna lines.
  ctx.fillStyle = '#5d5670'
  for (const [x, y, w, h] of [
    [-bodyW / 2, -sh / 2 + s * 0.19, s * METAL, s * 0.013], [bodyW / 2 - s * METAL, -sh / 2 + s * 0.19, s * METAL, s * 0.013],
    [-bodyW / 2, sh / 2 - s * 0.2, s * METAL, s * 0.013], [bodyW / 2 - s * METAL, sh / 2 - s * 0.2, s * METAL, s * 0.013],
    [s * 0.305, -bodyH / 2, s * 0.013, s * METAL], [-s * 0.32, bodyH / 2 - s * METAL, s * 0.013, s * METAL],
  ]) ctx.fillRect(x, y, w, h)

  squircle(ctx, glassW, glassH, s * 0.218)
  ctx.fillStyle = '#000'
  ctx.fill()
  // Earpiece slit.
  ctx.fillStyle = '#26242a'
  ctx.beginPath()
  ctx.roundRect(-s * 0.11, -glassH / 2, s * 0.22, s * 0.006, s * 0.003)
  ctx.fill()

  ctx.save()
  squircle(ctx, s, sh, s * 0.19)
  ctx.clip()
  ctx.fillStyle = '#fff'
  ctx.fillRect(-s / 2, -sh / 2, s, sh)
  if (screen) {
    // Fit to width, align to the top. A short image continues with its own last row of pixels.
    const h = s * screen.height / screen.width
    ctx.drawImage(downscaled(screen, s), -s / 2, -sh / 2, s, h)
    if (h < sh) ctx.drawImage(screen, 0, screen.height - 1, screen.width, 1, -s / 2, -sh / 2 + h - 1, s, sh - h + 2)
  } else {
    ctx.fillStyle = '#e6eae7'
    ctx.fillRect(-s / 2, -sh / 2, s, sh)
    ctx.fillStyle = '#6a746e'
    ctx.font = `600 ${s * 0.09}px "Figtree Variable", sans-serif`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(placeholder, 0, 0)
  }
  ctx.restore()

  // Dynamic Island with camera.
  const iw = s * 0.313, ih = s * 0.087, iy = -sh / 2 + s * 0.03
  ctx.fillStyle = '#000'
  ctx.beginPath()
  ctx.roundRect(-iw / 2, iy, iw, ih, ih / 2)
  ctx.fill()
  const lx = iw / 2 - ih / 2, ly = iy + ih / 2
  const lens = ctx.createRadialGradient(lx, ly, 0, lx, ly, ih * 0.2)
  lens.addColorStop(0, '#3b4bb0'); lens.addColorStop(0.45, '#161c55'); lens.addColorStop(1, '#07070d')
  ctx.fillStyle = lens
  ctx.beginPath()
  ctx.arc(lx, ly, ih * 0.2, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
}
