import { decode } from 'fast-png'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { ASSETS, FRAME_COUNT, SHOT_SIZES, slugify } from '../src/lib/manifest'

const root = path.resolve(import.meta.dirname, '../..')

function reference(folder: string) {
  const dir = path.join(root, folder)
  return readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter(e => e.isFile() && e.name !== '.DS_Store')
    .map(e => {
      const file = path.join(e.parentPath, e.name), png = decode(readFileSync(file))
      return `${path.relative(dir, file)} ${png.width}x${png.height}`
    }).sort()
}

// These compare against the original Bonfire folders, which sit next to this project.
describe.skipIf(!existsSync(path.join(root, 'assets-bonfire-pizza')))('output matches the reference folders', () => {
  it('assets', () => {
    expect(ASSETS.map(a => `${a.path} ${a.width}x${a.height}`).sort()).toEqual(reference('assets-bonfire-pizza'))
  })
  it('screenshots', () => {
    const ours = SHOT_SIZES.flatMap(s => Array.from({ length: FRAME_COUNT }, (_, i) => `${s.path(i)} ${s.width}x${s.height}`))
    expect(ours.sort()).toEqual(reference('screenshots-bonfire-pizza'))
  })
})

it('makes folder-safe slugs', () => {
  expect(slugify('Bonfire Pizza')).toBe('bonfire-pizza')
  expect(slugify("  Café Joe's & Co. ")).toBe('cafe-joes-co')
  expect(slugify('بون فائر')).toBe('')
})
