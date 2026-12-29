import { useCallback, useDeferredValue, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import mark from './assets/mark.png'
import wordmark from './assets/wordmark.png'
import { AssetsTab } from './components/AssetsTab'
import { BrandPanel } from './components/BrandPanel'
import { ExportSheet } from './components/ExportSheet'
import { DeviceMobile, Export, Grid, Reset, Swatches } from './components/icons'
import { ScreenshotsTab } from './components/ScreenshotsTab'
import { Sheet } from './components/Sheet'
import { loadProject, saveProject } from './lib/storage'
import { EMPTY, restore, useArtwork, type Need, type Project, type Tab } from './project'

const TABS = [
  { id: 'brand', label: 'Brand', Icon: Swatches },
  { id: 'assets', label: 'Assets', Icon: Grid },
  { id: 'screens', label: 'Screenshots', Icon: DeviceMobile },
] as const

export function App() {
  const [project, setProject] = useState<Project | null>(null)
  useEffect(() => {
    // Without storage (some private windows) the tool still works, it just starts empty.
    const ready = (saved?: Record<string, unknown>) => setProject(restore(saved))
    const fonts = Promise.all(['800 40px "Figtree Variable"', '500 21px "Schibsted Grotesk Variable"'].map(f => document.fonts.load(f)))
    Promise.all([loadProject<Record<string, unknown>>(), fonts]).then(([saved]) => ready(saved), () => ready())
  }, [])
  return project && <Workspace project={project} setProject={setProject} />
}

function Workspace({ project, setProject }: { project: Project; setProject: (fn: (p: Project | null) => Project) => void }) {
  // "Brand" is its own tab on phones only. On wide screens it is always visible beside the assets.
  const [tab, setTab] = useState<Tab>(() => project.logo ? 'assets' : 'brand')
  const [sheet, setSheet] = useState<'export' | 'reset' | null>(null)
  const set = useCallback((patch: Partial<Project>) => setProject(p => ({ ...p!, ...patch })), [setProject])
  const setLogo = useCallback((logo: File | null) => set({ logo, color: null, removeLogoBackground: null }), [set])
  const close = useCallback(() => setSheet(null), [])
  const art = useArtwork(project)
  // Previews may lag a moment behind while a color or slider is being dragged.
  const assets = useDeferredValue(art.assets)
  const shots = useDeferredValue(art.shots)
  const splash = useDeferredValue(art.autoSplash)

  useEffect(() => {
    const t = setTimeout(() => saveProject(project).catch(() => {}), 400)
    return () => clearTimeout(t)
  }, [project])

  // Each tab keeps its own scroll position, as in a native app.
  const scroll = useRef<Partial<Record<Tab, number>>>({})
  const target = useRef<string | null>(null)
  const go = (next: Tab) => {
    if (next === tab) return window.scrollTo({ top: 0, behavior: 'smooth' })
    scroll.current[tab] = window.scrollY
    setTab(next)
  }
  useLayoutEffect(() => { window.scrollTo(0, scroll.current[tab] ?? 0) }, [tab])

  const fix = (need: Need) => {
    setSheet(null)
    target.current = need.target ?? null
    if (need.tab !== tab) go(need.tab)
    // Wait for the sheet to close and the tab to appear before moving to the field.
    setTimeout(() => {
      const el = target.current && document.getElementById(target.current)
      if (el) { (el.closest('.field, .filedrop') ?? el).scrollIntoView({ block: 'center' }); el.focus({ preventScroll: true }) }
    }, 80)
  }

  return (
    <div className="app" data-tab={tab} style={{ '--brand': art.color } as CSSProperties}>
      <header>
        <div className="title">
          <img className="mark" src={mark} alt="" />
          <h1><img src={wordmark} alt="LaunchPack" /></h1>
          {project.name.trim() && <span>{project.name}</span>}
        </div>
        <nav aria-label="Sections">
          {TABS.map(({ id, label, Icon }) => (
            <button key={id} type="button" data-id={id} aria-current={tab === id ? 'page' : undefined} onClick={() => go(id)}>
              <Icon size={25} weight={tab === id ? 'fill' : 'regular'} /><span>{label}</span>
            </button>
          ))}
        </nav>
        <div className="actions">
          <button type="button" className="button quiet" aria-label="New brand" onClick={() => setSheet('reset')}><Reset size={20} /><span>New brand</span></button>
          <button type="button" className="button primary" onClick={() => setSheet('export')}><Export size={20} weight="bold" />Export</button>
        </div>
      </header>
      <BrandPanel project={project} art={art} set={set} />
      <main>
        {tab === 'screens'
          ? <ScreenshotsTab project={project} art={art} shots={shots} set={set} />
          : <AssetsTab art={assets} splash={splash} name={project.name} onLogo={setLogo} />}
      </main>
      <ExportSheet open={sheet === 'export'} art={art} onClose={close} onFix={fix} />
      <Sheet open={sheet === 'reset'} title="Start a new brand?" onClose={close}>
        <p>This clears the current logo, screens and settings. Files you have already exported are not affected.</p>
        <div className="row">
          <button type="button" className="button" onClick={close}>Keep this brand</button>
          <button type="button" className="button danger" onClick={() => { setProject(() => EMPTY); scroll.current = {}; setTab('brand'); setSheet(null) }}>Clear and start new</button>
        </div>
      </Sheet>
    </div>
  )
}
