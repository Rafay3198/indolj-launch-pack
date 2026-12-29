import { downscaled, drawCover, luminance, makeCanvas, type Canvas } from './image'
import type { AssetSpec } from './manifest'

export interface AssetArt {
  logo: Canvas | null
  logoScale: number
  backgroundColor: string
  backgroundImage: Canvas | null
  footer: Canvas | null
  footerScale: number
  /** Built-in footers use the exact reference width; uploads are fitted into the space. */
  footerBuiltIn: boolean
}

export function renderAsset(spec: AssetSpec, art: AssetArt): Canvas {
  const { width, height } = spec
  const [canvas, ctx] = makeCanvas(width, height)
  ctx.fillStyle = art.backgroundColor
  ctx.fillRect(0, 0, width, height)
  if (art.backgroundImage) drawCover(ctx, art.backgroundImage, width, height)

  if (art.logo) {
    // Boxes were measured with a near-square logo, so wide logos may use some extra width.
    const maxW = Math.min(Math.min(spec.logo.w * 1.4, 0.84) * art.logoScale, 0.96) * width
    const maxH = Math.min(spec.logo.h * art.logoScale, 0.96) * height
    draw(ctx, art.logo, width / 2, spec.logo.cy * height, maxW, maxH)
  }
  if (spec.footer && art.footer) {
    const { w, cy } = spec.footer
    if (art.footerBuiltIn) {
      draw(ctx, art.footer, width / 2, cy * height, Math.min(w * art.footerScale, 0.92) * width, height)
    } else {
      draw(ctx, art.footer, width / 2, cy * height, Math.min(Math.min(w * 1.4, 0.8) * art.footerScale, 0.92) * width, (1 - cy) * height * 1.2 * art.footerScale)
    }
  }
  return canvas
}

function draw(ctx: CanvasRenderingContext2D, img: Canvas, cx: number, cy: number, maxW: number, maxH: number) {
  const s = Math.min(maxW / img.width, maxH / img.height)
  const w = img.width * s, h = img.height * s
  ctx.drawImage(downscaled(img, w), cx - w / 2, cy - h / 2, w, h)
}

/** Brightness (0 to 1) of the splash behind the footer, used to warn about an unreadable footer. */
export function footerBackdrop(spec: AssetSpec, art: AssetArt): number {
  const small = { ...spec, width: 128, height: 192 }
  const y = Math.round(spec.footer!.cy * small.height) - 4
  const d = renderAsset(small, { ...art, logo: null, footer: null }).getContext('2d')!.getImageData(36, y, 56, 8).data
  let sum = 0
  for (let i = 0; i < d.length; i += 4) sum += luminance(d[i], d[i + 1], d[i + 2])
  return sum / (d.length / 4)
}
