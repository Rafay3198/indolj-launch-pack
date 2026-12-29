import { useEffect, useId, useRef, type PointerEvent, type ReactNode } from 'react'
import { Close } from './icons'

/** A dialog on desktop, a bottom sheet that can be swiped away on phones. */
export function Sheet({ open, title, onClose, children }: { open: boolean; title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  const id = useId()
  const start = useRef<number | null>(null)
  useEffect(() => {
    const d = ref.current!
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
  }, [open])

  const down = (e: PointerEvent) => {
    if ((e.target as Element).closest('button') || !matchMedia('(max-width: 899px)').matches) return
    start.current = e.clientY
    e.currentTarget.setPointerCapture(e.pointerId)
    ref.current!.style.transition = 'none'
  }
  const move = (e: PointerEvent) => {
    if (start.current !== null) ref.current!.style.translate = `0 ${Math.max(0, e.clientY - start.current)}px`
  }
  const up = (e: PointerEvent) => {
    if (start.current === null) return
    const far = e.type === 'pointerup' && e.clientY - start.current > 90
    start.current = null
    ref.current!.style.transition = ''
    ref.current!.style.translate = ''
    if (far) onClose()
  }

  return (
    <dialog ref={ref} className="sheet" aria-labelledby={id} onClose={onClose} onClick={e => { if (e.target === e.currentTarget) onClose() }}>
      <div className="sheet-body">
        <div className="sheet-head" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
          <h2 id={id}>{title}</h2>
          <button type="button" className="icon-button" aria-label="Close" onClick={onClose}><Close size={20} /></button>
        </div>
        {children}
      </div>
    </dialog>
  )
}
