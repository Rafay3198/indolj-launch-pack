import { useEffect, useId, useRef, useState, type CSSProperties, type DragEvent, type ReactNode } from 'react'
import type { Canvas } from '../lib/image'
import { Close, Image } from './icons'

export function Field({ label, htmlFor, hint, children }: { label: string; htmlFor?: string; hint?: ReactNode; children: ReactNode }) {
  return (
    <div className="field">
      <label htmlFor={htmlFor}>{label}</label>
      {children}
      {hint && <p className="hint">{hint}</p>}
    </div>
  )
}

export const IMAGE_TYPES = 'image/png,image/jpeg,image/webp,image/svg+xml'

export function useFileUrl(file: File | null | undefined) {
  const [url, setUrl] = useState<string>()
  useEffect(() => {
    if (!file) return setUrl(undefined)
    const u = URL.createObjectURL(file)
    setUrl(u)
    return () => URL.revokeObjectURL(u)
  }, [file])
  return url
}

export function FileDrop({ id: givenId, label, file, error, optional, onChange }: {
  id?: string; label: string; file: File | null | undefined; error?: string | null; optional?: string
  onChange: (f: File | null) => void
}) {
  const autoId = useId()
  const id = givenId ?? autoId
  const [over, setOver] = useState(false)
  const url = useFileUrl(file)
  const drop = (e: DragEvent) => {
    e.preventDefault()
    setOver(false)
    const f = e.dataTransfer.files[0]
    if (f) onChange(f)
  }
  return (
    <div className="filedrop-wrap">
      <div className={`filedrop${over ? ' over' : ''}`}
        onDragOver={e => { e.preventDefault(); setOver(true) }} onDragLeave={() => setOver(false)} onDrop={drop}>
        <input id={id} type="file" accept={IMAGE_TYPES} aria-label={label}
          onChange={e => { const f = e.target.files?.[0]; if (f) onChange(f); e.target.value = '' }} />
        <label htmlFor={id}>
          {url && !error ? <img src={url} alt="" /> : <span className="plus"><Image size={24} /></span>}
          <span className="filedrop-text">
            <strong>{label}</strong>
            <span>{file ? file.name : optional ?? 'PNG, SVG, JPG or WebP'}</span>
          </span>
        </label>
        {file && <button type="button" className="remove" aria-label={`Remove ${label}`} onClick={() => onChange(null)}><Close size={18} /></button>}
      </div>
      {error && <p className="error" role="alert">{error}</p>}
    </div>
  )
}

export function ColorField({ label, value, swatches = [], onChange }: {
  label: string; value: string; swatches?: string[]; onChange: (v: string) => void
}) {
  const id = useId()
  const [text, setText] = useState(value)
  useEffect(() => setText(value), [value])
  const type = (v: string) => {
    setText(v)
    const hex = v.startsWith('#') ? v : `#${v}`
    if (/^#[0-9a-f]{6}$/i.test(hex)) onChange(hex.toLowerCase())
  }
  return (
    <Field label={label} htmlFor={id}>
      <div className="color">
        <div className="color-value">
          <input type="color" value={value} aria-label={`${label} picker`} onChange={e => onChange(e.target.value)} />
          <input id={id} type="text" value={text} autoCapitalize="none" autoComplete="off" spellCheck={false} maxLength={7} onChange={e => type(e.target.value)} onBlur={() => setText(value)} />
        </div>
        {[...new Set(swatches)].map(c => (
          <button key={c} type="button" className="swatch" aria-label={`${label} ${c}`} aria-pressed={c === value} style={{ background: c }} onClick={() => onChange(c)} />
        ))}
      </div>
    </Field>
  )
}

export function SizeField({ id, label, value, onChange }: { id: string; label: string; value: number; onChange: (v: number) => void }) {
  return (
    <div className="field">
      <div className="split"><label htmlFor={id}>{label}</label><span>{Math.round(value * 100)}%</span></div>
      <input id={id} type="range" min={0.5} max={1.5} step={0.05} value={value}
        style={{ '--fill': `${(value - 0.5) * 100}%` } as CSSProperties} onChange={e => onChange(+e.target.value)} />
    </div>
  )
}

export function Segmented<T extends string>({ label, value, options, onChange }: {
  label: string; value: T; options: { value: T; label: string }[]; onChange: (v: T) => void
}) {
  return (
    <div className="segmented" role="group" aria-label={label}>
      {options.map(o => (
        <button key={o.value} type="button" aria-pressed={o.value === value} onClick={() => onChange(o.value)}>{o.label}</button>
      ))}
    </div>
  )
}

/** Shows a rendered canvas without copying it through an image URL. */
export function CanvasView({ render, label }: { render: () => Canvas; label: string }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const canvas = render()
    canvas.setAttribute('role', 'img')
    canvas.setAttribute('aria-label', label)
    ref.current!.replaceChildren(canvas)
  }, [render, label])
  return <div className="canvas" ref={ref} />
}
