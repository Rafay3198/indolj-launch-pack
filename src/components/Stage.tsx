import { memo, useCallback } from 'react'
import logoUrl from '../assets/logo.png'
import { downscaled, makeCanvas, type Canvas } from '../lib/image'
import { ASSETS } from '../lib/manifest'
import { drawPhone } from '../lib/phoneFrame'
import { renderAsset, type AssetArt } from '../lib/renderAsset'
import { CanvasView, FileDrop } from './controls'

const FEATURE = ASSETS.find(a => a.width === 1024 && a.height === 500)!
const ICON = ASSETS.find(a => a.path.endsWith('0-white-1024.png'))!

function phone(screen: Canvas): Canvas {
  const [canvas, ctx] = makeCanvas(552, 1130)
  drawPhone(ctx, { cx: 276, cy: 565, screen: 480 }, screen)
  return canvas
}

/** A phone home screen where only the brand's own icon is real. */
function homeScreen(icon: Canvas, name: string): Canvas {
  const [canvas, ctx] = makeCanvas(600, 1303)
  ctx.fillStyle = '#24272b'
  ctx.fillRect(0, 0, 600, 1303)
  const size = 104, gap = (600 - size * 4) / 5
  for (let i = 0; i < 24; i++) {
    const col = i % 4, row = Math.floor(i / 4)
    const x = gap + col * (size + gap), y = 170 + row * 168
    ctx.beginPath()
    ctx.roundRect(x, y, size, size, size * 0.235)
    if (i === 5) {
      ctx.save()
      ctx.clip()
      ctx.drawImage(downscaled(icon, size), x, y, size, size)
      ctx.restore()
      ctx.fillStyle = '#fff'
      ctx.font = '500 21px "Schibsted Grotesk Variable", sans-serif'
      ctx.textAlign = 'center'
      let label = name.trim() || 'Your app'
      while (label.length > 3 && ctx.measureText(label).width > size + gap * 0.8) label = label.replace(/…?$/, '').slice(0, -1).trimEnd() + '…'
      ctx.fillText(label, x + size / 2, y + size + 28)
    } else {
      ctx.fillStyle = 'rgba(255,255,255,.1)'
      ctx.fill()
    }
  }
  return canvas
}

export const Stage = memo(function Stage({ art, splash, name, onLogo }: {
  art: AssetArt; splash: Canvas | null; name: string; onLogo: (f: File | null) => void
}) {
  const home = useCallback(() => phone(homeScreen(renderAsset(ICON, art), name)), [art, name])
  const open = useCallback(() => phone(splash!), [splash])
  const feature = useCallback(() => renderAsset(FEATURE, art), [art])
  if (!art.logo) {
    return (
      <div className="stage empty">
        <img src={logoUrl} alt="LaunchPack, indolj from keenu" className="stage-logo" />
        <h2>Start with a logo</h2>
        <p>LaunchPack turns it into every icon, splash screen and store graphic the app needs.</p>
        <FileDrop label="Choose a logo" file={null} onChange={onLogo} />
      </div>
    )
  }
  return (
    <div className="stage">
      <div className="stage-phone back"><CanvasView render={home} label="App icon on a phone home screen" /></div>
      {splash && <div className="stage-phone front"><CanvasView render={open} label="Splash screen on a phone" /></div>}
      <div className="stage-feature"><CanvasView render={feature} label="Google Play feature graphic" /></div>
    </div>
  )
})
