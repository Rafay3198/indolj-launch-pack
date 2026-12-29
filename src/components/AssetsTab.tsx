import { memo, useCallback } from 'react'
import type { Canvas } from '../lib/image'
import { ASSETS, type AssetSpec } from '../lib/manifest'
import { renderAsset, type AssetArt } from '../lib/renderAsset'
import { CanvasView } from './controls'
import { Stage } from './Stage'

const GROUPS = [...new Set(ASSETS.map(a => a.group))].map(name => ({ name, specs: ASSETS.filter(a => a.group === name) }))

export const AssetsTab = memo(function AssetsTab({ art, splash, name, onLogo }: {
  art: AssetArt; splash: Canvas | null; name: string; onLogo: (f: File | null) => void
}) {
  return (
    <>
      <Stage art={art} splash={splash} name={name} onLogo={onLogo} />
      {art.logo && GROUPS.map(g => (
        <section key={g.name} className="card">
          <div className="card-head"><h2>{g.name}</h2><span>{g.specs.length === 1 ? '1 file' : `${g.specs.length} files`}</span></div>
          <div className="assets" tabIndex={0} role="group" aria-label={`${g.name} files`}>
            {g.specs.map(spec => <AssetTile key={spec.path} spec={spec} art={art} />)}
          </div>
        </section>
      ))}
    </>
  )
})

function AssetTile({ spec, art }: { spec: AssetSpec; art: AssetArt }) {
  const render = useCallback(() => renderAsset(spec, art), [spec, art])
  const parts = spec.path.split('/')
  const name = parts.pop()!
  // Small icons show at real size; larger files shrink to a common height.
  const shown = Math.min(spec.height, 184)
  return (
    <figure style={{ width: Math.max(138, shown * spec.width / spec.height) }}>
      <div className="thumb" style={{ width: shown * spec.width / spec.height }}><CanvasView render={render} label={spec.path} /></div>
      <figcaption><b>{name}</b>{parts.length > 1 && <span>{parts.at(-1)}</span>}<span>{spec.width} × {spec.height}</span></figcaption>
    </figure>
  )
}
