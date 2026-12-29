import JSZip from 'jszip'
import { encodePng } from './encodePng'
import type { Canvas } from './image'
import { ASSETS, FRAME_COUNT, SHOT_SIZES } from './manifest'
import { renderAsset, type AssetArt } from './renderAsset'
import { renderScreenshot, type ShotArt } from './renderScreenshot'

export interface ExportJob {
  slug: string
  assets?: AssetArt
  shots?: ShotArt
  onProgress?: (done: number, total: number) => void
}

export async function buildZip({ slug, assets, shots, onProgress }: ExportJob): Promise<Blob> {
  const zip = new JSZip()
  const total = (assets ? ASSETS.length : 0) + (shots ? SHOT_SIZES.length * FRAME_COUNT : 0)
  let done = 0
  const add = async (path: string, blob: Blob) => {
    zip.file(path, await blob.arrayBuffer(), { createFolders: false })
    onProgress?.(++done, total)
  }
  // Phones limit total canvas memory, so give each canvas back as soon as its PNG exists.
  const encode = async (canvas: Canvas, opaque?: boolean) => {
    const blob = await encodePng(canvas, opaque)
    canvas.width = canvas.height = 0
    return blob
  }
  if (assets) for (const spec of ASSETS) {
    await add(`assets-${slug}/${spec.path}`, await encode(renderAsset(spec, assets), spec.opaque))
  }
  if (shots) {
    await document.fonts.load('800 40px "Figtree Variable"')
    for (const size of SHOT_SIZES) for (let i = 0; i < FRAME_COUNT; i++) {
      await add(`screenshots-${slug}/${size.path(i)}`, await encode(renderScreenshot(i, size, shots)))
    }
  }
  return zip.generateAsync({ type: 'blob', mimeType: 'application/zip' }) // PNGs are already compressed, so store them as they are
}

/** Opens the phone's share sheet (Save to Files, Drive, WhatsApp…). Needs https and a fresh tap. */
export const canShareZip = (file: File) => !!navigator.canShare?.({ files: [file] })

export function download(blob: Blob, name: string) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 60_000)
}
