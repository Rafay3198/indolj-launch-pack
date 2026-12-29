import { useCallback, useState } from 'react'
import { FRAME_COUNT, SHOT_SIZES, type ShotSize, type SizeKey } from '../lib/manifest'
import { renderScreenshot, type ShotArt } from '../lib/renderScreenshot'
import type { Artwork, Project } from '../project'
import { SCREEN_COUNT } from '../templates/types'
import { ColorField, CanvasView, Field, Segmented } from './controls'
import { ScreenList } from './ScreenList'
import { TemplatePicker } from './TemplatePicker'

const SHORT: Record<SizeKey, string> = { ios67: '6.7″', ios65: '6.5″', ios55: '5.5″', android: 'Android' }

export function ScreenshotsTab({ project: p, art, shots, set }: {
  project: Project; art: Artwork; shots: ShotArt; set: (patch: Partial<Project>) => void
}) {
  const [key, setKey] = useState<SizeKey>('ios67')
  const size = SHOT_SIZES.find(s => s.key === key)!
  return (
    <>
      <section className="listing">
        <div className="listing-head">
          <div><h2>Store listing</h2><p>{size.label}, {size.width} × {size.height}</p></div>
          <Segmented label="Preview size" value={key} onChange={setKey} options={SHOT_SIZES.map(s => ({ value: s.key, label: SHORT[s.key] }))} />
        </div>
        <div className="shots" tabIndex={0} role="group" aria-label="Screenshot previews">
          {Array.from({ length: FRAME_COUNT }, (_, i) => <Shot key={i} frame={i} size={size} shots={shots} />)}
        </div>
        {key === 'android' && (
          <p className="hint">360 × 760 matches your existing format, but it is taller than the 2:1 limit in Google Play's published screenshot rules. If Play Console rejects a file, this size is why.</p>
        )}
      </section>
      <section className="card">
        <div className="card-head"><h2>Template</h2></div>
        <TemplatePicker value={p.templateId} shots={shots} onChange={templateId => set({ templateId })} />
        <ColorField label="Screenshot background" value={art.shots.background} swatches={[art.color, ...art.palette, '#17181a', '#ffffff']}
          onChange={c => set({ shotBackground: c === art.color ? null : c })} />
        {art.shots.template.hasHeadings && (
          <div className="headings">
            {p.headings.map((h, i) => (
              <Field key={i} label={`Heading ${i + 1}`} htmlFor={`heading-${i}`}>
                <input id={`heading-${i}`} type="text" value={h} enterKeyHint="done" onChange={e => set({ headings: p.headings.map((v, j) => j === i ? e.target.value : v) })} />
              </Field>
            ))}
          </div>
        )}
      </section>
      <section className="card">
        <div className="card-head"><h2>App screens</h2><span>{Math.min(p.screens.length, SCREEN_COUNT)} of {SCREEN_COUNT}</span></div>
        <ScreenList screens={p.screens} art={art} onChange={screens => set({ screens })} />
      </section>
    </>
  )
}

function Shot({ frame, size, shots }: { frame: number; size: ShotSize; shots: ShotArt }) {
  const render = useCallback(() => renderScreenshot(frame, size, shots, Math.min(1, 600 / size.width)), [frame, size, shots])
  return <CanvasView render={render} label={`Screenshot ${frame + 1}, ${size.label}`} />
}
