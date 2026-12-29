import { useEffect, useMemo, useRef, useState } from 'react'
import colorFooterUrl from '../indoljcolorfooter.png'
import whiteFooterUrl from '../indoljwhitefooter.png'
import { loadImage, prepareLogo, logoColors, type Canvas } from './lib/image'
import { ASSETS, PHONE_SPLASH, slugify } from './lib/manifest'
import { footerBackdrop, renderAsset, type AssetArt } from './lib/renderAsset'
import type { ShotArt } from './lib/renderScreenshot'
import { TEMPLATES } from './templates'
import { DEFAULT_HEADINGS } from './templates/headline'
import { SCREEN_COUNT } from './templates/types'

export interface Screen {
  id: string
  /** null is the splash made from the logo. */
  file: File | null
}

export interface Project {
  name: string
  /** null follows the brand name. */
  slug: string | null
  /** null follows the logo. */
  color: string | null
  logo: File | null
  /** null removes a flat background whenever one is found. */
  removeLogoBackground: boolean | null
  logoScale: number
  background: string
  backgroundImage: File | null
  footerMode: 'color' | 'white' | 'custom' | 'off'
  footer: File | null
  footerScale: number
  templateId: string
  /** null follows the brand color. */
  shotBackground: string | null
  /** In display order; only the first six are used. */
  screens: Screen[]
  headings: string[]
}

export const EMPTY: Project = {
  name: '', slug: null, color: null, logo: null, removeLogoBackground: null, logoScale: 1,
  background: '#ffffff', backgroundImage: null, footerMode: 'color', footer: null, footerScale: 1,
  templateId: TEMPLATES[0].id, shotBackground: null, screens: [{ id: 'splash', file: null }], headings: DEFAULT_HEADINGS,
}

/** Accepts projects saved before screens became a sortable list. */
export function restore(saved?: Record<string, unknown>): Project {
  const p = { ...EMPTY, ...saved } as Project
  if (!['color', 'white', 'custom', 'off'].includes(p.footerMode)) p.footerMode = 'color'
  if (!Array.isArray(p.screens)) {
    const old = p.screens as Record<string, File | undefined>
    p.screens = ['splash', 'login', 'register', 'home', 'product', 'cart']
      .filter(id => id === 'splash' || old[id]).map(id => ({ id, file: old[id] ?? null }))
  }
  return p
}

/** crypto.randomUUID is missing when a phone opens the tool over plain http on the local network. */
const newId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`

/** Adds uploads in natural file-name order. The logo splash gives way when six real screens exist. */
export function addScreens(current: Screen[], files: File[]): Screen[] {
  const added = [...files].sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }))
    .map(file => ({ id: newId(), file }))
  const all = [...current, ...added]
  const uploads = all.filter(s => s.file)
  return uploads.length >= SCREEN_COUNT ? uploads : all
}

const FALLBACK_COLOR = '#3d4b55'

const UNREADABLE = 'This file could not be read as an image. Try a PNG, JPG, WebP or SVG.'

export type Tab = 'brand' | 'assets' | 'screens'
/** Something still missing before an export, and where to fix it. */
export interface Need { text: string; tab: Tab; target?: string }

interface Loaded { image: Canvas | null; error: string | null; loading: boolean }

export function useImage(file: Blob | null | undefined): Loaded {
  const [state, setState] = useState<{ file: Blob | null; image: Canvas | null; error: string | null }>({ file: null, image: null, error: null })
  useEffect(() => {
    if (!file) return
    let live = true
    loadImage(file).then(
      image => live && setState({ file, image, error: null }),
      () => live && setState({ file, image: null, error: UNREADABLE }),
    )
    return () => { live = false }
  }, [file])
  if (!file) return { image: null, error: null, loading: false }
  return state.file === file ? { ...state, loading: false } : { image: null, error: null, loading: true }
}

/** Decodes a changing list of files, each one only once. */
function useImages(files: File[]): Map<File, Loaded> {
  const [loaded, setLoaded] = useState<Map<File, Loaded>>(new Map())
  const started = useRef(new WeakSet<File>())
  useEffect(() => {
    const keep = new Set(files)
    setLoaded(m => [...m.keys()].every(f => keep.has(f)) ? m : new Map([...m].filter(([f]) => keep.has(f))))
    for (const file of files) {
      if (started.current.has(file)) continue
      started.current.add(file)
      const done = (v: Loaded) => setLoaded(m => new Map(m).set(file, v))
      loadImage(file).then(image => done({ image, error: null, loading: false }), () => done({ image: null, error: UNREADABLE, loading: false }))
    }
  }, [files])
  return loaded
}

function useBuiltInFooter(url: string) {
  const [blob, setBlob] = useState<Blob | null>(null)
  useEffect(() => { fetch(url).then(r => r.blob()).then(setBlob) }, [url])
  return useImage(blob).image
}

const LAUNCH = ASSETS.find(a => a.path.startsWith('iOS_launch_screen'))!

/** Turns stored settings into decoded, ready-to-draw artwork plus the reasons an export is blocked. */
export function useArtwork(p: Project) {
  const rawLogo = useImage(p.logo)
  const backgroundImage = useImage(p.backgroundImage)
  const customFooter = useImage(p.footer)
  const colorFooter = useBuiltInFooter(colorFooterUrl)
  const whiteFooter = useBuiltInFooter(whiteFooterUrl)
  const files = useMemo(() => p.screens.flatMap(s => s.file ?? []), [p.screens])
  const loaded = useImages(files)

  const logo = useMemo(() => rawLogo.image && prepareLogo(rawLogo.image, p.removeLogoBackground ?? true), [rawLogo.image, p.removeLogoBackground])
  const palette = useMemo(() => logo ? logoColors(logo.image) : [], [logo])
  const color = p.color ?? palette[0] ?? FALLBACK_COLOR
  const slug = p.slug ?? slugify(p.name)

  const footer = p.footerMode === 'off' ? null : p.footerMode === 'custom' ? customFooter.image : p.footerMode === 'white' ? whiteFooter : colorFooter
  const footerBuiltIn = p.footerMode === 'color' || p.footerMode === 'white'
  const assets: AssetArt = useMemo(() => ({
    logo: logo?.image ?? null, logoScale: p.logoScale, backgroundColor: p.background,
    backgroundImage: backgroundImage.image, footer, footerScale: p.footerScale, footerBuiltIn,
  }), [logo, p.logoScale, p.background, backgroundImage.image, footer, p.footerScale, footerBuiltIn])

  const backdrop = useMemo(() => footerBuiltIn ? footerBackdrop(LAUNCH, assets) : null, [assets, footerBuiltIn])
  /** The built-in footer that would read better on this background, if the current one is hard to see. */
  const betterFooter = backdrop === null ? null
    : p.footerMode === 'color' && backdrop < 0.18 ? 'white' as const
    : p.footerMode === 'white' && backdrop > 0.6 ? 'color' as const : null

  const autoSplash = useMemo(() => assets.logo && renderAsset(PHONE_SPLASH, assets), [assets])
  const template = TEMPLATES.find(t => t.id === p.templateId) ?? TEMPLATES[0]
  const background = p.shotBackground ?? color
  const shots: ShotArt = useMemo(() => ({
    template, background, headings: p.headings,
    screens: p.screens.slice(0, SCREEN_COUNT).map(s => s.file ? loaded.get(s.file)?.image ?? null : autoSplash),
  }), [template, background, autoSplash, p.headings, p.screens, loaded])

  const missingBrand: Need[] = [
    ...(slug ? [] : [p.name.trim() ? { text: 'Add a folder name', tab: 'brand' as const, target: 'slug' } : { text: 'Add the brand name', tab: 'brand' as const, target: 'brand' }]),
    ...(logo ? [] : [{ text: 'Add a logo', tab: 'brand' as const, target: 'logo' }]),
  ]
  const missingAssets: Need[] = [
    ...missingBrand,
    ...(p.footerMode === 'custom' && !customFooter.image ? [{ text: 'Add a footer image', tab: 'brand' as const, target: 'footer' }] : []),
    ...(footerBuiltIn && !footer ? [{ text: 'Wait for the footer to load', tab: 'brand' as const }] : []),
    ...(p.backgroundImage && !backgroundImage.image ? [{ text: 'Replace the background image', tab: 'brand' as const, target: 'background-image' }] : []),
  ]
  const used = p.screens.slice(0, SCREEN_COUNT)
  const short = SCREEN_COUNT - used.length
  const unready = used.flatMap((s, i) => s.file && !loaded.get(s.file)?.image ? [{ text: `Replace screen ${i + 1}`, tab: 'screens' as const, target: 'add-screens' }] : [])
  // The logo splash uses the footer and background, so it needs the asset settings to be complete too.
  const missingShots: Need[] = [
    ...(used.some(s => !s.file) ? missingAssets : missingBrand),
    ...(short > 0 ? [{ text: `Add ${short} more ${short === 1 ? 'screen' : 'screens'}`, tab: 'screens' as const, target: 'add-screens' }] : []),
    ...unready,
  ]

  return {
    logo, logoError: rawLogo.error, color, palette, slug, assets, shots, autoSplash, betterFooter,
    screenError: (s: Screen) => s.file ? loaded.get(s.file)?.error ?? null : null,
    backgroundError: backgroundImage.error, footerError: customFooter.error,
    missingAssets, missingShots,
  }
}
export type Artwork = ReturnType<typeof useArtwork>
