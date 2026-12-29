import { useCallback } from 'react'
import { SHOT_SIZES } from '../lib/manifest'
import { renderScreenshot, type ShotArt } from '../lib/renderScreenshot'
import { TEMPLATES } from '../templates'
import type { Template } from '../templates/types'
import { CanvasView } from './controls'

const SIZE = SHOT_SIZES[0]

export function TemplatePicker({ value, shots, onChange }: { value: string; shots: ShotArt; onChange: (id: string) => void }) {
  return (
    <div className="templates" role="radiogroup" aria-label="Template">
      {TEMPLATES.map(t => (
        <label key={t.id} className="template">
          <input type="radio" name="template" value={t.id} checked={t.id === value} onChange={() => onChange(t.id)} />
          <span className="template-thumbs">{[1, 2, 4].map(f => <Thumb key={f} frame={f} template={t} shots={shots} />)}</span>
          <strong>{t.name}</strong>
          <span>{t.description}</span>
        </label>
      ))}
    </div>
  )
}

function Thumb({ frame, template, shots }: { frame: number; template: Template; shots: ShotArt }) {
  const render = useCallback(() => renderScreenshot(frame, SIZE, { ...shots, template }, 0.14), [frame, template, shots])
  return <CanvasView render={render} label={`${template.name} example`} />
}
