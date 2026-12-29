export type Canvas = HTMLCanvasElement

export function makeCanvas(width: number, height: number): [Canvas, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(width))
  canvas.height = Math.max(1, Math.round(height))
  const ctx = canvas.getContext('2d')!
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'
  return [canvas, ctx]
}

const MAX_SIDE = 3000
const SVG_SIDE = 2048

/** Decodes any browser-supported image into a canvas. SVGs are rasterised large so they stay sharp. */
export async function loadImage(file: Blob): Promise<Canvas> {
  const isSvg = file.type === 'image/svg+xml'
  let source = file
  if (isSvg) source = await withSvgSize(file)
  const url = URL.createObjectURL(source)
  try {
    const img = new Image()
    img.src = url
    await img.decode()
    const w = img.naturalWidth, h = img.naturalHeight
    if (!w || !h) throw new Error('Image has no size')
    const scale = isSvg ? SVG_SIDE / Math.max(w, h) : Math.min(1, MAX_SIDE / Math.max(w, h))
    const [canvas, ctx] = makeCanvas(w * scale, h * scale)
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
    return canvas
  } finally {
    URL.revokeObjectURL(url)
  }
}

/** Some browsers give an SVG without width/height no intrinsic size, so take it from the viewBox. */
async function withSvgSize(file: Blob): Promise<Blob> {
  const doc = new DOMParser().parseFromString(await file.text(), 'image/svg+xml')
  const svg = doc.documentElement
  const box = svg.getAttribute('viewBox')?.trim().split(/[\s,]+/).map(Number)
  if (box?.length === 4 && box[2] > 0 && box[3] > 0) {
    svg.setAttribute('width', String(box[2]))
    svg.setAttribute('height', String(box[3]))
  }
  return new Blob([new XMLSerializer().serializeToString(doc)], { type: 'image/svg+xml' })
}

/** Halves repeatedly before the last draw, so 20px icons stay clean in every browser. */
export function downscaled(src: Canvas, targetWidth: number): Canvas {
  let current = src
  while (current.width / 2 >= targetWidth && current.width > 2 && current.height > 2) {
    const [next, ctx] = makeCanvas(current.width / 2, current.height / 2)
    ctx.drawImage(current, 0, 0, next.width, next.height)
    current = next
  }
  return current
}

export function drawCover(ctx: CanvasRenderingContext2D, img: Canvas, width: number, height: number) {
  const s = Math.max(width / img.width, height / img.height)
  ctx.drawImage(downscaled(img, img.width * s), (width - img.width * s) / 2, (height - img.height * s) / 2, img.width * s, img.height * s)
}

export interface PreparedLogo {
  image: Canvas
  /** True when the upload had a flat, opaque background that can be removed. */
  hasSolidBackground: boolean
}

/** Trims empty margins and, if asked, cuts out a flat background colour (typical for JPG logos). */
export function prepareLogo(source: Canvas, removeBackground: boolean): PreparedLogo {
  const { width: w, height: h } = source
  const [canvas, ctx] = makeCanvas(w, h)
  ctx.drawImage(source, 0, 0)
  const img = ctx.getImageData(0, 0, w, h)
  const d = img.data
  const bg = flatBackground(d, w, h)
  const dist = (p: number) => Math.max(Math.abs(d[p * 4] - bg![0]), Math.abs(d[p * 4 + 1] - bg![1]), Math.abs(d[p * 4 + 2] - bg![2]))

  let isContent = (p: number) => d[p * 4 + 3] > 8
  if (bg) {
    const TOLERANCE = 24
    isContent = p => dist(p) > TOLERANCE
    if (removeBackground) {
      // Flood fill from the edges only, so the same colour inside the logo survives.
      const outside = new Uint8Array(w * h)
      const stack: number[] = []
      const visit = (p: number) => { if (!outside[p] && dist(p) <= TOLERANCE) { outside[p] = 1; stack.push(p) } }
      for (let x = 0; x < w; x++) { visit(x); visit((h - 1) * w + x) }
      for (let y = 0; y < h; y++) { visit(y * w); visit(y * w + w - 1) }
      while (stack.length) {
        const p = stack.pop()!, x = p % w
        if (x > 0) visit(p - 1)
        if (x < w - 1) visit(p + 1)
        if (p >= w) visit(p - w)
        if (p < w * (h - 1)) visit(p + w)
      }
      const original = d.slice()
      for (let p = 0; p < w * h; p++) {
        if (outside[p]) { d[p * 4 + 3] = 0; continue }
        const x = p % w
        const inner = edgeInterior(p, x, w, h, outside)
        if (inner < 0) continue
        // Edge pixel: a blend of logo and background. Recover its opacity and use the logo's own colour.
        const full = Math.max(...[0, 1, 2].map(c => Math.abs(original[inner * 4 + c] - bg[c])))
        const own = Math.max(...[0, 1, 2].map(c => Math.abs(original[p * 4 + c] - bg[c])))
        const alpha = full > own ? own / full : 1
        if (alpha < 1) {
          for (let c = 0; c < 3; c++) d[p * 4 + c] = original[inner * 4 + c]
          d[p * 4 + 3] = Math.round(alpha * 255)
        }
      }
      ctx.putImageData(img, 0, 0)
      isContent = p => d[p * 4 + 3] > 8
    }
  }

  let x0 = w, y0 = h, x1 = -1, y1 = -1
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (isContent(y * w + x)) {
    if (x < x0) x0 = x
    if (x > x1) x1 = x
    if (y < y0) y0 = y
    if (y > y1) y1 = y
  }
  if (x1 < 0) return { image: canvas, hasSolidBackground: !!bg }
  const [out, octx] = makeCanvas(x1 - x0 + 1, y1 - y0 + 1)
  octx.drawImage(canvas, -x0, -y0)
  return { image: out, hasSolidBackground: !!bg }
}

/** For a pixel touching the outside, the index two pixels further inside; otherwise -1. */
function edgeInterior(p: number, x: number, w: number, h: number, outside: Uint8Array): number {
  const y = (p - x) / w
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const ox = x + dx, oy = y + dy
    if (ox < 0 || oy < 0 || ox >= w || oy >= h || !outside[oy * w + ox]) continue
    for (const step of [2, 1]) {
      const ix = x - dx * step, iy = y - dy * step
      if (ix >= 0 && iy >= 0 && ix < w && iy < h && !outside[iy * w + ix]) return iy * w + ix
    }
  }
  return -1
}

function flatBackground(d: Uint8ClampedArray, w: number, h: number): [number, number, number] | null {
  const at = (x: number, y: number) => { const i = (y * w + x) * 4; return [d[i], d[i + 1], d[i + 2], d[i + 3]] }
  const corners = [at(0, 0), at(w - 1, 0), at(0, h - 1), at(w - 1, h - 1)]
  const first = corners[0]
  const flat = corners.every(c => c[3] > 250 && c.every((v, i) => Math.abs(v - first[i]) < 14))
  return flat ? [first[0], first[1], first[2]] : null
}

export const toHex = (r: number, g: number, b: number) => '#' + [r, g, b].map(v => Math.round(v).toString(16).padStart(2, '0')).join('')

/** Up to four distinct vivid colours, most common first. Empty for a black, white or grey logo. */
export function logoColors(logo: Canvas): string[] {
  const [small, ctx] = makeCanvas(96, 96 * logo.height / logo.width)
  ctx.drawImage(downscaled(logo, 96), 0, 0, small.width, small.height)
  const d = ctx.getImageData(0, 0, small.width, small.height).data
  const bins = new Map<number, [score: number, n: number, r: number, g: number, b: number]>()
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 200) continue
    const [r, g, b] = [d[i], d[i + 1], d[i + 2]]
    const max = Math.max(r, g, b), sat = max ? (max - Math.min(r, g, b)) / max : 0
    if (sat < 0.3 || max < 50) continue
    const key = (r >> 5 << 6) | (g >> 5 << 3) | (b >> 5)
    const bin = bins.get(key) ?? [0, 0, 0, 0, 0]
    bins.set(key, [bin[0] + sat, bin[1] + 1, bin[2] + r, bin[3] + g, bin[4] + b])
  }
  const picked: number[][] = []
  const total = small.width * small.height
  for (const [, n, r, g, b] of [...bins.values()].sort((x, y) => y[0] - x[0])) {
    if (picked.length === 4 || (picked.length && n < total * 0.004)) break
    const c = [r / n, g / n, b / n]
    if (picked.every(p => Math.hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2]) > 100)) picked.push(c)
  }
  return picked.map(([r, g, b]) => toHex(r, g, b))
}

export function luminance(r: number, g: number, b: number) {
  const f = (v: number) => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b)
}
export function isDarkHex(hex: string) {
  const n = parseInt(hex.slice(1), 16)
  return luminance(n >> 16, (n >> 8) & 255, n & 255) < 0.35
}
