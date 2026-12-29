import { useEffect, useState } from 'react'
import { buildZip, canShareZip, download } from '../lib/exportZip'
import { ASSETS, FRAME_COUNT, SHOT_SIZES } from '../lib/manifest'
import type { Artwork, Need } from '../project'
import { CaretRight, CheckCircle, Download, Share } from './icons'
import { Sheet } from './Sheet'

type Kind = 'assets' | 'screenshots' | 'launchpack'
const SHOTS = SHOT_SIZES.length * FRAME_COUNT
const PACKS: { kind: Kind; title: string; detail: string; count: number }[] = [
  { kind: 'assets', title: 'App assets', detail: 'Icons, splash screens, store graphics', count: ASSETS.length },
  { kind: 'screenshots', title: 'Store screenshots', detail: 'Three iPhone sizes and Android', count: SHOTS },
  { kind: 'launchpack', title: 'Everything', detail: 'Both folders in one ZIP', count: ASSETS.length + SHOTS },
]

type State = { at: 'idle' } | { at: 'busy'; done: number; total: number } | { at: 'done'; file: File } | { at: 'failed'; reason: string }

export function ExportSheet({ open, art, onClose, onFix }: { open: boolean; art: Artwork; onClose: () => void; onFix: (n: Need) => void }) {
  const [state, setState] = useState<State>({ at: 'idle' })
  const busy = state.at === 'busy'
  // Artwork changes make a finished ZIP out of date.
  useEffect(() => setState(s => s.at === 'busy' ? s : { at: 'idle' }), [art.assets, art.shots, art.slug])

  const needs: Record<Kind, Need[]> = {
    assets: art.missingAssets,
    screenshots: art.missingShots,
    launchpack: [...art.missingAssets, ...art.missingShots.filter(n => !art.missingAssets.some(m => m.text === n.text))],
  }

  const run = async (kind: Kind, total: number) => {
    setState({ at: 'busy', done: 0, total })
    try {
      const blob = await buildZip({
        slug: art.slug,
        assets: kind !== 'screenshots' ? art.assets : undefined,
        shots: kind !== 'assets' ? art.shots : undefined,
        onProgress: (done, total) => setState({ at: 'busy', done, total }),
      })
      const file = new File([blob], `${kind}-${art.slug}.zip`, { type: 'application/zip' })
      setState({ at: 'done', file })
      // Phones get to choose between sharing and saving; computers just download.
      if (!(matchMedia('(pointer: coarse)').matches && canShareZip(file))) download(file, file.name)
    } catch (e) {
      setState({ at: 'failed', reason: e instanceof Error ? e.message : 'unknown error' })
    }
  }

  return (
    <Sheet open={open} title="Export" onClose={onClose}>
      <div role="status">
        {state.at === 'busy' && (
          <div className="export-state">
            <strong>Making your files</strong>
            <progress value={state.done} max={state.total} aria-label="Export progress" />
            <span>{state.done} of {state.total}</span>
          </div>
        )}
        {state.at === 'failed' && <p className="error">The export stopped: {state.reason}. Try again.</p>}
        {state.at === 'done' && (
          <div className="export-state">
            <CheckCircle size={36} weight="fill" className="ok" />
            <strong>{state.file.name}</strong>
            <span>{(state.file.size / 1e6).toFixed(1)} MB, ready</span>
            <div className="row">
              {canShareZip(state.file) && (
                <button type="button" className="button primary" onClick={() => navigator.share({ files: [state.file] }).catch(() => {})}><Share size={20} />Share</button>
              )}
              <button type="button" className="button" onClick={() => download(state.file, state.file.name)}><Download size={20} />Download</button>
            </div>
          </div>
        )}
      </div>
      <ul className="packs">
        {PACKS.map(({ kind, title, detail, count }) => {
          const missing = needs[kind]
          return (
            <li key={kind}>
              <button type="button" className="pack" disabled={busy || missing.length > 0} onClick={() => run(kind, count)} aria-label={`Export ${title.toLowerCase()}`}>
                <span><strong>{title}</strong><span>{detail}</span></span>
                <span className="count">{count} files</span>
                <Download size={22} />
              </button>
            </li>
          )
        })}
      </ul>
      {needs.launchpack.length > 0 && !busy && (
        <div className="needs">
          <h3>Still needed</h3>
          {needs.launchpack.map(n => (
            <button key={n.text} type="button" onClick={() => onFix(n)}>
              <span>{n.text}{!needs.assets.includes(n) && <small>For screenshots</small>}</span><CaretRight size={18} />
            </button>
          ))}
        </div>
      )}
    </Sheet>
  )
}
