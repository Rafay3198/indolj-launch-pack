import { useCallback } from 'react'
import { slugify } from '../lib/manifest'
import type { Artwork, Project } from '../project'
import { CanvasView, ColorField, Field, FileDrop, Segmented, SizeField } from './controls'

export function BrandPanel({ project: p, art, set }: { project: Project; art: Artwork; set: (patch: Partial<Project>) => void }) {
  const logo = art.logo?.image
  const showLogo = useCallback(() => {
    const c = document.createElement('canvas')
    c.width = logo!.width
    c.height = logo!.height
    c.getContext('2d')!.drawImage(logo!, 0, 0)
    return c
  }, [logo])
  return (
    <aside className="panel" aria-label="Brand settings">
      <section className="card">
        <h2>Identity</h2>
        <div className={`logo-well${logo ? ' filled' : ''}`}>
          {logo && <div className="logo-view" style={{ background: p.background, aspectRatio: '16 / 9' }}>
            <div style={{ width: `${Math.min(70, 62 * logo.width / logo.height / (16 / 9))}%` }}><CanvasView render={showLogo} label="Current logo" /></div>
          </div>}
          <FileDrop id="logo" label="Logo" file={p.logo} error={art.logoError} onChange={logo => set({ logo, color: null, removeLogoBackground: null })} />
        </div>
        {art.logo?.hasSolidBackground && (
          <label className="switch">
            <span>Remove plain background<small>A transparent PNG or SVG gives the cleanest edges.</small></span>
            <input type="checkbox" role="switch" checked={p.removeLogoBackground ?? true} onChange={e => set({ removeLogoBackground: e.target.checked })} />
          </label>
        )}
        <Field label="Brand name" htmlFor="brand">
          <input id="brand" type="text" value={p.name} placeholder="Bonfire Pizza" autoComplete="off" enterKeyHint="done" onChange={e => set({ name: e.target.value })} />
        </Field>
        <Field label="Folder name" htmlFor="slug" hint={art.slug ? `Exports as assets-${art.slug}` : undefined}>
          <input id="slug" type="text" value={art.slug} placeholder="bonfire-pizza" autoComplete="off" autoCapitalize="none" spellCheck={false}
            onChange={e => set({ slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]+/g, '-') })}
            onBlur={e => set({ slug: slugify(e.target.value) || null })} />
        </Field>
      </section>
      <section className="card">
        <h2>Look</h2>
        <ColorField label="Brand color" value={art.color} swatches={art.palette} onChange={color => set({ color })} />
        <ColorField label="Background" value={p.background} swatches={['#ffffff', '#17181a', ...art.palette.slice(0, 3)]} onChange={background => set({ background })} />
        <FileDrop id="background-image" label="Background image" optional="Optional, covers the color" file={p.backgroundImage} error={art.backgroundError}
          onChange={backgroundImage => set({ backgroundImage })} />
        <SizeField id="scale" label="Logo size" value={p.logoScale} onChange={logoScale => set({ logoScale })} />
      </section>
      <section className="card">
        <h2>Splash footer</h2>
        <Segmented label="Splash footer" value={p.footerMode} onChange={footerMode => set({ footerMode })}
          options={[{ value: 'color', label: 'Color' }, { value: 'white', label: 'White' }, { value: 'custom', label: 'Upload' }, { value: 'off', label: 'None' }]} />
        {art.betterFooter && (
          <p className="hint">The {p.footerMode} footer is hard to read on this background.{' '}
            <button type="button" className="link" onClick={() => set({ footerMode: art.betterFooter! })}>Use the {art.betterFooter} footer</button>
          </p>
        )}
        {p.footerMode === 'custom' && <FileDrop id="footer" label="Footer image" file={p.footer} error={art.footerError} onChange={footer => set({ footer })} />}
        {p.footerMode !== 'off' && <SizeField id="footer-scale" label="Footer size" value={p.footerScale} onChange={footerScale => set({ footerScale })} />}
      </section>
    </aside>
  )
}
