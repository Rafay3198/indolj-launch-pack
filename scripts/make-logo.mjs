// Cuts logo-launchpack.png into the header images and app icons. Run again after replacing the logo with the same layout.
import { chromium } from '@playwright/test'
import fs from 'node:fs'
import path from 'node:path'
const root = path.resolve(import.meta.dirname, '..')
const logo = fs.readFileSync(path.join(root, 'logo-launchpack.png')).toString('base64')
const browser = await chromium.launch()
const page = await browser.newPage()
const files = await page.evaluate(async src => {
  const img = new Image()
  img.src = 'data:image/png;base64,' + src
  await img.decode()
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; return [c, x] }
  // Trims a horizontal band of the logo to its visible pixels.
  const cut = (y0, y1) => {
    const [c, x] = canvas(img.width, y1 - y0)
    x.drawImage(img, 0, -y0)
    const d = x.getImageData(0, 0, c.width, c.height).data
    let l = c.width, t = c.height, r = 0, b = 0
    for (let y = 0; y < c.height; y++) for (let i = 0; i < c.width; i++) if (d[(y * c.width + i) * 4 + 3] > 8) { l = Math.min(l, i); r = Math.max(r, i + 1); t = Math.min(t, y); b = Math.max(b, y + 1) }
    const [o, ox] = canvas(r - l, b - t)
    ox.drawImage(c, -l, -t)
    return o
  }
  const mark = cut(0, 615), word = cut(615, 765), full = cut(0, img.height)
  const icon = (size, fill, round) => {
    const [c, x] = canvas(size, size)
    x.fillStyle = '#fff'
    x.beginPath(); x.roundRect(0, 0, size, size, round ? size * 0.22 : 0); x.fill()
    const h = size * fill, w = h * mark.width / mark.height
    x.drawImage(mark, (size - w) / 2, (size - h) / 2, w, h)
    return c
  }
  const out = {
    'src/assets/mark.png': mark, 'src/assets/wordmark.png': word, 'src/assets/logo.png': full,
    'public/icon-64.png': icon(64, 0.84, true), 'public/icon-192.png': icon(192, 0.7, true), 'public/icon-512.png': icon(512, 0.7, true),
    'public/icon-180.png': icon(180, 0.68), 'public/icon-maskable-512.png': icon(512, 0.56),
  }
  return Object.entries(out).map(([name, c]) => [name, c.toDataURL().split(',')[1]])
}, logo)
for (const [name, data] of files) fs.writeFileSync(path.join(root, name), Buffer.from(data, 'base64'))
await browser.close()
