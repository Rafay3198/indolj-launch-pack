import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { addScreens, type Artwork, type Screen } from '../project'
import { FRAME_SCREENS, SCREEN_COUNT } from '../templates/types'
import { IMAGE_TYPES, useFileUrl } from './controls'
import { ArrowLeft, ArrowRight, Close, Grip, Images } from './icons'
import { useReorder } from './useReorder'

/** Says where a screen ends up, e.g. position 2 is the left phone of screenshot 2. */
function destination(index: number) {
  const frame = FRAME_SCREENS.findIndex(f => f.includes(index))
  if (frame < 0) return 'Not used'
  const phones = FRAME_SCREENS[frame]
  return `Screenshot ${frame + 1}${phones.length > 1 ? (phones[0] === index ? ', left' : ', right') : ''}`
}

export function ScreenList({ screens, art, onChange }: { screens: Screen[]; art: Artwork; onChange: (s: Screen[]) => void }) {
  const [over, setOver] = useState(false)
  /** On phones, tapping a grip opens move buttons for that row, for anyone who cannot drag. */
  const [opened, setOpened] = useState<string | null>(null)
  const refocus = useRef<string | null>(null)

  const add = (files: FileList | null) => { if (files?.length) onChange(addScreens(screens, [...files])) }
  const move = (from: number, to: number) => {
    if (to < 0 || to >= screens.length) return
    const next = [...screens]
    next.splice(to, 0, ...next.splice(from, 1))
    onChange(next)
  }
  const { list, start, style, position, dragging, justDragged } = useReorder(move)

  // Reordering moves the card in the page, which would otherwise drop keyboard focus.
  const step = (i: number, by: number, control: string) => { refocus.current = `[data-id="${screens[i].id}"] .${control}`; move(i, i + by) }
  useEffect(() => {
    const selector = refocus.current
    refocus.current = null
    if (!selector) return
    const wanted = list.current?.querySelector<HTMLButtonElement>(selector)
    ;(wanted?.disabled ? wanted.parentElement!.querySelector<HTMLButtonElement>('button:enabled') : wanted)?.focus()
  }, [screens, list])
  const keys = (e: KeyboardEvent, i: number) => {
    const by = e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : 0
    if (by) { e.preventDefault(); step(i, by, 'grip') }
  }

  return (
    <>
      <div className={`filedrop${over ? ' over' : ''}`}
        onDragOver={e => { e.preventDefault(); setOver(true) }} onDragLeave={() => setOver(false)}
        onDrop={e => { e.preventDefault(); setOver(false); add(e.dataTransfer.files) }}>
        <input id="add-screens" type="file" multiple accept={IMAGE_TYPES} aria-label="Add screenshots" onChange={e => { add(e.target.files); e.target.value = '' }} />
        <label htmlFor="add-screens">
          <span className="plus"><Images size={24} /></span>
          <span className="filedrop-text"><strong>Add screenshots</strong><span>Pick them all at once, then drag into order</span></span>
        </label>
      </div>
      {screens.length > 0 && (
        <ol className={`screens${dragging !== null ? ' sorting' : ''}`} ref={list}>
          {screens.map((s, i) => {
            const error = art.screenError(s)
            const name = s.file?.name ?? 'Splash from logo'
            return (
              <li key={s.id} data-id={s.id} style={style(i)} onPointerDown={e => start(e, i)}
                className={`screen${i >= SCREEN_COUNT ? ' unused' : ''}${dragging === i ? ' dragging' : ''}${opened === s.id ? ' opened' : ''}`}>
                <div className="screen-image"><ScreenImage screen={s} art={art} /></div>
                <div className="screen-text">
                  <strong>{destination(position(i))}</strong>
                  <span title={name}>{name}</span>
                  {error && <span className="error" role="alert">{error}</span>}
                </div>
                <div className="screen-actions">
                  <button type="button" className="earlier" aria-label={`Move ${name} earlier`} disabled={i === 0} onClick={() => step(i, -1, 'earlier')}><ArrowLeft size={18} /></button>
                  <button type="button" className="later" aria-label={`Move ${name} later`} disabled={i === screens.length - 1} onClick={() => step(i, 1, 'later')}><ArrowRight size={18} /></button>
                  <button type="button" className="delete" aria-label={`Remove ${name}`} onClick={() => onChange(screens.filter(x => x.id !== s.id))}><Close size={18} /></button>
                  <button type="button" className="grip" aria-label={`Reorder ${name}`} aria-expanded={opened === s.id} onKeyDown={e => keys(e, i)}
                    onClick={() => { if (!justDragged.current) setOpened(o => o === s.id ? null : s.id) }}><Grip size={22} weight="bold" /></button>
                </div>
              </li>
            )
          })}
        </ol>
      )}
      {screens.every(s => s.file) && (
        <button type="button" className="link" onClick={() => onChange([{ id: 'splash', file: null }, ...screens])}>Add splash from logo</button>
      )}
    </>
  )
}

function ScreenImage({ screen, art }: { screen: Screen; art: Artwork }) {
  const url = useFileUrl(screen.file)
  const ref = useRef<HTMLCanvasElement>(null)
  const splash = screen.file ? null : art.autoSplash
  useEffect(() => {
    const c = ref.current
    if (!c || !splash) return
    c.width = splash.width / 4
    c.height = splash.height / 4
    c.getContext('2d')!.drawImage(splash, 0, 0, c.width, c.height)
  }, [splash])
  if (screen.file) return url ? <img src={url} alt="" draggable={false} /> : null
  return splash ? <canvas ref={ref} /> : <span className="no-logo">Needs a logo</span>
}
