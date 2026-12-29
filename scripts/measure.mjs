// Measures logo/footer placement in the reference folder.
import { decode } from 'fast-png'
import fs from 'node:fs'
import path from 'node:path'
const root = path.resolve(import.meta.dirname, '../../assets-bonfire-pizza')
const files = fs.readdirSync(root, { recursive: true }).filter(f => f.endsWith('.png')).sort()
const load = f => { const p = decode(fs.readFileSync(f)); if (p.channels !== 4 || p.depth !== 8) throw new Error(`${f}: ch${p.channels} d${p.depth}`); return p }
const bbox = (p, y0, y1) => {
  let a = 1e9, b = 1e9, c = -1, d = -1, minA = 255
  for (let y = y0; y < y1; y++) for (let x = 0; x < p.width; x++) {
    const i = (y * p.width + x) * 4, al = p.data[i + 3] / 255
    minA = Math.min(minA, p.data[i + 3])
    const m = Math.min(p.data[i], p.data[i + 1], p.data[i + 2]) * al + 255 * (1 - al)
    if (m < 225) { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x + 1); d = Math.max(d, y + 1) }
  }
  const r = (v, s) => +(v / s).toFixed(3)
  return { px: [a, b, c, d], w: r(c - a, p.width), h: r(d - b, p.height), cx: r((a + c) / 2, p.width), cy: r((b + d) / 2, p.height), minA }
}
for (const f of files) {
  const p = load(path.join(root, f)), launch = f.includes('launch_screen.png'), s = launch ? Math.floor(p.height * .8) : p.height
  console.log(f, `${p.width}x${p.height}`, 'logo', JSON.stringify(bbox(p, 0, s)), launch ? 'footer ' + JSON.stringify(bbox(p, s, p.height)) : '', 'corner', [...p.data.slice(0, 4)].join())
}
