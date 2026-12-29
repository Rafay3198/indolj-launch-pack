import { FRAME_SCREENS, type Template } from '../templates/types'
import { isDarkHex, makeCanvas, type Canvas } from './image'
import type { ShotSize } from './manifest'
import { drawPhone, drawPhoneShadow } from './phoneFrame'

export interface ShotArt {
  template: Template
  background: string
  /** App screens in the user's order. */
  screens: (Canvas | null)[]
  headings: string[]
}

/** Renders one store screenshot. `scale` below 1 gives a cheaper preview of the same layout. */
export function renderScreenshot(frame: number, size: ShotSize, art: ShotArt, scale = 1): Canvas {
  const [canvas, ctx] = makeCanvas(size.width * scale, size.height * scale)
  ctx.fillStyle = art.background
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  const layout = art.template.layout(frame, size)
  const phones = layout.phones.map(p => ({ ...p, cx: p.cx * scale, cy: p.cy * scale, screen: p.screen * scale }))
  phones.forEach(p => drawPhoneShadow(ctx, p))
  phones.forEach((p, i) => {
    const n = FRAME_SCREENS[frame][i]
    drawPhone(ctx, p, art.screens[n] ?? null, `Screen ${n + 1}`)
  })
  const text = art.headings[frame]?.trim()
  if (layout.heading && text) {
    drawHeading(ctx, text, layout.heading.top * scale, layout.heading.bottom * scale, isDarkHex(art.background) ? '#fff' : '#14181a')
  }
  return canvas
}

function drawHeading(ctx: CanvasRenderingContext2D, text: string, top: number, bottom: number, color: string) {
  const w = ctx.canvas.width, maxW = w * 0.86, maxH = bottom - top
  let size = w * 0.1, lines: string[] = []
  for (; size > w * 0.03; size *= 0.94) {
    ctx.font = `800 ${size}px "Figtree Variable", sans-serif`
    lines = wrap(ctx, text, maxW)
    if (lines.length * size * 1.12 <= maxH && lines.every(l => ctx.measureText(l).width <= maxW)) break
  }
  ctx.fillStyle = color
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  const start = (top + bottom) / 2 - (lines.length - 1) * size * 1.12 / 2
  lines.forEach((l, i) => ctx.fillText(l, w / 2, start + i * size * 1.12))
}

function wrap(ctx: CanvasRenderingContext2D, text: string, maxW: number) {
  const lines: string[] = []
  let line = ''
  for (const word of text.split(/\s+/)) {
    const next = line ? `${line} ${word}` : word
    if (line && ctx.measureText(next).width > maxW) { lines.push(line); line = word } else line = next
  }
  return [...lines, line]
}
