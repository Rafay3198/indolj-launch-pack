import { devices, expect, test, type Page } from '@playwright/test'
import { decode } from 'fast-png'
import JSZip from 'jszip'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { ASSETS, FRAME_COUNT, SHOT_SIZES } from '../src/lib/manifest'

const root = path.resolve(import.meta.dirname, '../..')
const out = path.join(import.meta.dirname, 'output')
const LOGO = path.join(root, 'assets-bonfire-pizza/1,024-px-by-1024-px.png')

// The Bonfire reference folders live next to the project and are not part of the repository.
test.skip(!existsSync(LOGO), 'needs ../assets-bonfire-pizza and ../screenshots-bonfire-pizza')

/** Cuts the app screens back out of the finished 6.7" reference mockups. */
async function referenceScreens(page: Page) {
  const cuts = { login: [1, 0], register: [1, 1], home: [2, 0], product: [3, 0], cart: [4, 0] } as const
  const files: Record<string, { name: string; mimeType: string; buffer: Buffer }> = {}
  for (const [slot, [frame, phone]] of Object.entries(cuts)) {
    const src = readFileSync(path.join(root, 'screenshots-bonfire-pizza', SHOT_SIZES[0].path(frame))).toString('base64')
    const data = await page.evaluate(async ({ src, frame, phone }) => {
      const load = new Function('p', 'return import(p)')
      const { bonfire } = await load('/src/templates/bonfire.ts')
      const { SHOT_SIZES } = await load('/src/lib/manifest.ts')
      const p = bonfire.layout(frame, SHOT_SIZES[0]).phones[phone]
      const img = new Image()
      img.src = 'data:image/png;base64,' + src
      await img.decode()
      const c = document.createElement('canvas')
      c.width = 1179; c.height = 2560
      const x = c.getContext('2d')!
      x.fillStyle = '#fff'
      x.fillRect(0, 0, c.width, c.height)
      x.translate(c.width / 2, c.height / 2)
      x.scale(c.width / p.screen, c.width / p.screen)
      x.rotate(-(p.rotate ?? 0) * Math.PI / 180)
      x.drawImage(img, -p.cx, -p.cy)
      return c.toDataURL('image/png').split(',')[1]
    }, { src, frame, phone })
    files[slot] = { name: `${slot}.png`, mimeType: 'image/png', buffer: Buffer.from(data, 'base64') }
  }
  return files
}

async function expectReady(page: Page) {
  await openExport(page)
  await expect(pack(page, 'store screenshots')).toBeEnabled()
  await closeSheet(page)
}

const names = (page: Page) => page.locator('.screen-text span[title]').allTextContents()

/** Uploads all screens in one go, then sorts them into store order. */
async function uploadInOrder(page: Page) {
  const files = await referenceScreens(page)
  await page.getByLabel('Add screenshots').setInputFiles(Object.values(files))
  await expect.poll(() => names(page)).toEqual(['Splash from logo', 'cart.png', 'home.png', 'login.png', 'product.png', 'register.png'])
  const cards = page.locator('.screen')
  await cards.nth(1).dragTo(cards.nth(5)) // cart to the end
  await expect.poll(() => names(page)).toEqual(['Splash from logo', 'home.png', 'login.png', 'product.png', 'register.png', 'cart.png'])
  await page.getByRole('button', { name: 'Move home.png later' }).click()
  await expect(page.getByRole('button', { name: 'Move home.png later' })).toBeFocused()
  await cards.nth(4).dragTo(cards.nth(2)) // register before home
  await expect.poll(() => names(page)).toEqual(['Splash from logo', 'login.png', 'register.png', 'home.png', 'product.png', 'cart.png'])
  return files
}

type Pack = 'app assets' | 'store screenshots' | 'everything'

async function openExport(page: Page) {
  await page.getByRole('button', { name: 'Export', exact: true }).click()
  await expect(page.getByRole('dialog', { name: 'Export' })).toBeVisible()
}
const closeSheet = (page: Page) => page.getByRole('button', { name: 'Close' }).click()
const pack = (page: Page, name: Pack) => page.getByRole('button', { name: `Export ${name}` })

async function exportZip(page: Page, name: Pack) {
  await openExport(page)
  const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 50_000 }), pack(page, name).click()])
  const buffer = readFileSync(await dl.path())
  await expect(page.getByRole('status')).toContainText('ready')
  await closeSheet(page)
  return { name: dl.suggestedFilename(), zip: await JSZip.loadAsync(buffer) }
}

async function contents(zip: JSZip, dir: string) {
  const list: string[] = []
  for (const f of Object.values(zip.files)) {
    const buf = await f.async('nodebuffer'), png = decode(buf)
    list.push(`${f.name} ${png.width}x${png.height}`)
    const file = path.join(out, dir, f.name)
    mkdirSync(path.dirname(file), { recursive: true })
    writeFileSync(file, buf)
  }
  return list.sort()
}

const assetList = (slug: string) => ASSETS.map(a => `assets-${slug}/${a.path} ${a.width}x${a.height}`)
const shotList = (slug: string) => SHOT_SIZES.flatMap(s =>
  Array.from({ length: FRAME_COUNT }, (_, i) => `screenshots-${slug}/${s.path(i)} ${s.width}x${s.height}`))

test('exports the assets ZIP and remembers the brand', async ({ page }) => {
  await page.goto('/')
  await openExport(page)
  await expect(pack(page, 'app assets')).toBeDisabled()
  await page.getByRole('button', { name: 'Add the brand name' }).click()
  await expect(page.getByLabel('Brand name')).toBeFocused()
  await page.getByLabel('Brand name').fill('Bonfire Pizza')
  await page.getByLabel('Logo', { exact: true }).setInputFiles(LOGO)
  const { name, zip } = await exportZip(page, 'app assets')
  expect(name).toBe('assets-bonfire-pizza.zip')
  expect(await contents(zip, 'default')).toEqual(assetList('bonfire-pizza').sort())
  const icon = decode(await zip.file('assets-bonfire-pizza/iOS_app_icon/0-white-1024.png')!.async('uint8array'))
  expect(icon.channels).toBe(3)
  await page.screenshot({ path: path.join(out, 'ui-assets.png'), fullPage: true })
  await page.waitForTimeout(700)
  await page.reload()
  await expect(page.getByLabel('Brand name')).toHaveValue('Bonfire Pizza')
  await openExport(page)
  await expect(pack(page, 'app assets')).toBeEnabled()
})

for (const template of ['Bonfire', 'Straight', 'Headline']) {
  test(`exports the ${template} screenshots`, async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', e => errors.push(e.message))
    await page.goto('/')
    await page.getByLabel('Brand name').fill('Bonfire Pizza')
    await page.getByLabel('Logo', { exact: true }).setInputFiles(LOGO)
    await page.getByRole('button', { name: 'Screenshots', exact: true }).click()
    await openExport(page)
    await expect(page.getByRole('button', { name: /Add 5 more screens/ })).toBeVisible()
    await closeSheet(page)
    await uploadInOrder(page)
    await page.getByRole('radio', { name: new RegExp(template) }).check()
    await page.screenshot({ path: path.join(out, `ui-${template}.png`), fullPage: true })
    const both = template === 'Bonfire'
    const { name, zip } = await exportZip(page, both ? 'everything' : 'store screenshots')
    expect(name).toBe(`${both ? 'launchpack' : 'screenshots'}-bonfire-pizza.zip`)
    expect(await contents(zip, template)).toEqual([...(both ? assetList('bonfire-pizza') : []), ...shotList('bonfire-pizza')].sort())
    expect(errors).toEqual([])
  })
}

const svg = (w: number, h: number, body: string) => ({ name: 'logo.svg', mimeType: 'image/svg+xml', buffer: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}">${body}</svg>`) })
const EDGE_CASES = [
  { id: 'wide', logo: svg(900, 160, '<rect width="900" height="160" rx="80" fill="#1d5fd1"/>'), bg: '#101820', footer: null },
  { id: 'tall', logo: svg(160, 900, '<rect width="160" height="900" rx="80" fill="#e0a100"/>'), bg: '#ffffff', footer: 'None' },
  { id: 'dark-solid-logo', logo: LOGO, bg: '#1b2a49', footer: null },
]
for (const c of EDGE_CASES) {
  test(`edge case: ${c.id}`, async ({ page }) => {
    await page.goto('/')
    await page.getByLabel('Brand name').fill(c.id)
    await page.getByLabel('Logo', { exact: true }).setInputFiles(c.logo)
    await page.getByRole('textbox', { name: 'Background', exact: true }).fill(c.bg)
    if (c.footer) await page.getByRole('button', { name: c.footer }).click()
    const { zip } = await exportZip(page, 'app assets')
    expect(await contents(zip, 'edge')).toEqual(assetList(c.id).sort())
  })
}

test('edge case: JPG logo, background image, unreadable file', async ({ page }) => {
  await page.goto('/')
  await page.getByLabel('Brand name').fill('jpg')
  await page.getByLabel('Logo', { exact: true }).setInputFiles({ name: 'bad.png', mimeType: 'image/png', buffer: Buffer.from('nope') })
  await expect(page.getByRole('alert')).toContainText('could not be read')
  await openExport(page)
  await expect(pack(page, 'app assets')).toBeDisabled()
  await closeSheet(page)
  const jpg = await page.evaluate(async src => {
    const img = new Image(); img.src = 'data:image/png;base64,' + src; await img.decode()
    const c = document.createElement('canvas'); c.width = c.height = 1024; c.getContext('2d')!.drawImage(img, 0, 0)
    return c.toDataURL('image/jpeg', 0.85).split(',')[1]
  }, readFileSync(LOGO).toString('base64'))
  await page.getByLabel('Logo', { exact: true }).setInputFiles({ name: 'logo.jpg', mimeType: 'image/jpeg', buffer: Buffer.from(jpg, 'base64') })
  await page.getByLabel('Background image').setInputFiles(svg(300, 200, '<defs><linearGradient id="g" x2="1" y2="1"><stop stop-color="#123"/><stop offset="1" stop-color="#265"/></linearGradient></defs><rect width="300" height="200" fill="url(#g)"/>'))
  const { zip } = await exportZip(page, 'app assets')
  expect(await contents(zip, 'edge')).toEqual(assetList('jpg').sort())
})

test('extra screens, logo splash and saved order', async ({ page }) => {
  await page.goto('/')
  await page.getByLabel('Brand name').fill('order')
  await page.getByLabel('Logo', { exact: true }).setInputFiles(LOGO)
  await page.getByRole('button', { name: 'Screenshots', exact: true }).click()
  const img = (n: number) => ({ ...svg(100, 217, `<rect width="100" height="217" fill="hsl(${n * 40} 60% 50%)"/>`), name: `s${n}.svg` })
  await page.getByLabel('Add screenshots').setInputFiles([10, 2, 1, 3, 4].map(img))
  await expect.poll(() => names(page)).toEqual(['Splash from logo', 's1.svg', 's2.svg', 's3.svg', 's4.svg', 's10.svg'])
  // Six real screens replace the logo splash; a seventh is kept but not used.
  await page.getByLabel('Add screenshots').setInputFiles([11, 12].map(img))
  await expect.poll(() => names(page)).toEqual(['s1.svg', 's2.svg', 's3.svg', 's4.svg', 's10.svg', 's11.svg', 's12.svg'])
  await expect(page.locator('.screen').nth(6)).toContainText('Not used')
  await expectReady(page)
  await page.getByRole('button', { name: 'Remove s1.svg' }).click()
  await page.getByRole('button', { name: 'Remove s2.svg' }).click()
  await openExport(page)
  await page.getByRole('button', { name: /Add 1 more screen/ }).click()
  await page.getByRole('button', { name: 'Add splash from logo' }).click()
  await expectReady(page)
  await page.waitForTimeout(700)
  await page.reload()
  await page.getByRole('button', { name: 'Screenshots', exact: true }).click()
  await expect.poll(() => names(page)).toEqual(['Splash from logo', 's3.svg', 's4.svg', 's10.svg', 's11.svg', 's12.svg'])
})

test('footer choices', async ({ page }) => {
  await page.goto('/')
  await page.getByLabel('Brand name').fill('footer')
  await page.getByLabel('Logo', { exact: true }).setInputFiles(LOGO)
  await expect(page.getByRole('button', { name: 'Color', exact: true })).toHaveAttribute('aria-pressed', 'true')
  await page.getByRole('textbox', { name: 'Background', exact: true }).fill('#1b2a49')
  await page.getByRole('button', { name: 'Use the white footer' }).click()
  await expect(page.getByRole('button', { name: 'White', exact: true })).toHaveAttribute('aria-pressed', 'true')
  // The footer slider changes the exported footer width by the same factor.
  const footerWidth = async () => {
    const { zip } = await exportZip(page, 'app assets')
    await contents(zip, 'white')
    const png = decode(await zip.file('assets-footer/iOS_launch_screen/launch_screen.png')!.async('uint8array'))
    let min = png.width, max = 0
    for (let y = 1700; y < 1900; y++) for (let x = 0; x < png.width; x++) {
      if (png.data[(y * png.width + x) * png.channels] > 140) { min = Math.min(min, x); max = Math.max(max, x) }
    }
    return max - min
  }
  const normal = await footerWidth()
  await page.getByLabel('Footer size').fill('1.5')
  expect(await footerWidth() / normal).toBeCloseTo(1.5, 1)
  await page.getByRole('button', { name: 'None', exact: true }).click()
  await expect(page.getByLabel('Footer size')).toBeHidden()
  await page.getByRole('button', { name: 'Upload', exact: true }).click()
  await openExport(page)
  await page.getByRole('button', { name: 'Add a footer image' }).click()
  await page.getByLabel('Footer image').setInputFiles(svg(400, 40, '<rect width="400" height="40" fill="#fc0"/>'))
  await contents((await exportZip(page, 'app assets')).zip, 'custom')
})

test.describe('on a phone', () => {
  const { defaultBrowserType: _, ...iphone } = devices['iPhone 14']
  test.use(iphone)

  test('works like an app: tabs, touch sorting, export sheet', async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', e => errors.push(e.message))
    const shot = (n: string) => page.screenshot({ path: path.join(out, `phone-${n}.png`) })
    const tab = (n: string) => page.getByRole('navigation').getByRole('button', { name: n }).tap()
    await page.goto('/')
    await page.waitForTimeout(400)
    await shot('empty')
    await page.getByLabel('Logo', { exact: true }).setInputFiles(LOGO)
    await page.getByLabel('Brand name').fill('Bonfire Pizza')
    await page.getByLabel('Brand name').blur()
    await page.waitForTimeout(500)
    await shot('brand')
    await tab('Assets')
    await expect(page.getByLabel('Brand name')).toBeHidden()
    await page.waitForTimeout(500)
    await shot('assets')
    await tab('Screenshots')
    await page.getByLabel('Add screenshots').setInputFiles(Object.values(await referenceScreens(page)))
    await expect(page.locator('.screen')).toHaveCount(6)
    await page.waitForTimeout(900)
    await shot('screens')

    // Drag "cart" to the bottom by its handle, with real touch events.
    const last = page.getByRole('button', { name: 'Reorder register.png' })
    await last.scrollIntoViewIfNeeded()
    const from = (await page.getByRole('button', { name: 'Reorder cart.png' }).boundingBox())!, to = (await last.boundingBox())!
    const cdp = await page.context().newCDPSession(page)
    const x = from.x + 22, y0 = from.y + 24, y1 = to.y + 24
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y: y0 }] })
    for (let i = 1; i <= 8; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y0 + (y1 - y0) * i / 8 }] })
    await page.waitForTimeout(250)
    await expect(page.locator('.screen', { hasText: 'cart.png' })).toContainText('Screenshot 5')
    await shot('sorting')
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await expect.poll(() => names(page)).toEqual(['Splash from logo', 'home.png', 'login.png', 'product.png', 'register.png', 'cart.png'])
    // The same without dragging: tap the handle, then the arrow.
    await page.getByRole('button', { name: 'Reorder home.png' }).tap()
    await page.getByRole('button', { name: 'Move home.png later' }).tap()
    await expect.poll(() => names(page)).toEqual(['Splash from logo', 'login.png', 'home.png', 'product.png', 'register.png', 'cart.png'])

    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390)
    const { zip } = await exportZip(page, 'everything')
    await openExport(page)
    await page.waitForTimeout(400)
    await shot('export')
    expect(Object.keys(zip.files)).toHaveLength(48)
    expect(errors).toEqual([])
  })

  test('fits a small phone', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 })
    await page.goto('/')
    await page.getByLabel('Brand name').fill('A Very Long Restaurant Brand Name')
    await page.getByLabel('Logo', { exact: true }).setInputFiles(LOGO)
    for (const t of ['Brand', 'Assets', 'Screenshots']) {
      await page.getByRole('navigation').getByRole('button', { name: t }).tap()
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
    }
    await page.screenshot({ path: path.join(out, 'phone-small.png'), fullPage: true })
  })
})
