import { encode } from 'fast-png'
import type { Canvas } from './image'

export function encodePng(canvas: Canvas, opaque = false): Promise<Blob> {
  if (opaque) return Promise.resolve(encodeOpaque(canvas))
  return new Promise((resolve, reject) =>
    canvas.toBlob(b => b ? resolve(b) : reject(new Error('The browser could not write a PNG')), 'image/png'))
}

/** RGB PNG with no alpha channel; canvas.toBlob cannot guarantee that. */
function encodeOpaque(canvas: Canvas): Blob {
  const { width, height } = canvas
  const rgba = canvas.getContext('2d')!.getImageData(0, 0, width, height).data
  const rgb = new Uint8Array(width * height * 3)
  for (let i = 0, j = 0; i < rgba.length; i += 4) { rgb[j++] = rgba[i]; rgb[j++] = rgba[i + 1]; rgb[j++] = rgba[i + 2] }
  return new Blob([encode({ width, height, data: rgb, channels: 3, depth: 8 }) as Uint8Array<ArrayBuffer>], { type: 'image/png' })
}
