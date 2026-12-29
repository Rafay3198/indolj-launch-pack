import { useEffect, useRef, useState, type PointerEvent } from 'react'

interface Drag { from: number; to: number; dx: number; dy: number; rects: DOMRect[] }

/**
 * Pointer-based sorting, so it works with a finger as well as a mouse. Touch starts from the
 * `.grip` handle only, which leaves the rest of the list free to scroll.
 */
export function useReorder(onMove: (from: number, to: number) => void) {
  const list = useRef<HTMLOListElement>(null)
  const [drag, setDrag] = useState<Drag | null>(null)
  const stop = useRef<(() => void) | null>(null)
  const latest = useRef(onMove)
  latest.current = onMove
  /** True right after a drag, so the click that ends it can be ignored. */
  const justDragged = useRef(false)
  useEffect(() => () => stop.current?.(), [])

  const start = (e: PointerEvent, from: number) => {
    const el = e.target as Element
    const grip = el.closest('.grip')
    if (e.button !== 0 || stop.current || (e.pointerType !== 'mouse' && !grip) || (!grip && el.closest('button'))) return
    const origin = { x: e.clientX, y: e.clientY, scroll: window.scrollY }
    let pointer = { x: e.clientX, y: e.clientY }
    let current: Drag | null = null
    let frame = 0
    justDragged.current = false

    const update = () => {
      const dx = pointer.x - origin.x, dy = pointer.y - origin.y + window.scrollY - origin.scroll
      if (!current) {
        if (Math.hypot(dx, dy) < 6) return
        current = { from, to: from, dx, dy, rects: [...list.current!.children].map(c => c.getBoundingClientRect()) }
        // Rects are taken now; shift them back to where they were when the drag began.
        const moved = window.scrollY - origin.scroll
        if (moved) current.rects = current.rects.map(r => new DOMRect(r.x, r.y + moved, r.width, r.height))
        frame = requestAnimationFrame(autoscroll)
      }
      const { rects } = current
      const x = rects[from].x + rects[from].width / 2 + dx, y = rects[from].y + rects[from].height / 2 + dy
      const distance = (r: DOMRect) => Math.hypot(r.x + r.width / 2 - x, r.y + r.height / 2 - y)
      const to = rects.reduce((best, r, i) => distance(r) < distance(rects[best]) ? i : best, 0)
      setDrag(current = { ...current, dx, dy, to })
    }
    const autoscroll = () => {
      const edge = 90, below = innerHeight - pointer.y
      const speed = pointer.y < edge ? pointer.y - edge : below < edge ? edge - below : 0
      if (speed) { window.scrollBy(0, speed / 8); update() }
      frame = requestAnimationFrame(autoscroll)
    }
    const move = (ev: globalThis.PointerEvent) => { if (ev.pointerId === e.pointerId) { pointer = { x: ev.clientX, y: ev.clientY }; update() } }
    const end = (ev: globalThis.PointerEvent) => {
      if (ev.pointerId !== e.pointerId) return
      stop.current?.()
      if (current && ev.type === 'pointerup') {
        justDragged.current = true
        setTimeout(() => { justDragged.current = false })
        if (current.to !== from) latest.current(from, current.to)
      }
    }
    addEventListener('pointermove', move)
    addEventListener('pointerup', end)
    addEventListener('pointercancel', end)
    stop.current = () => {
      cancelAnimationFrame(frame)
      removeEventListener('pointermove', move)
      removeEventListener('pointerup', end)
      removeEventListener('pointercancel', end)
      stop.current = null
      setDrag(null)
    }
  }

  /** The position item i would have if the drag ended now. */
  const position = (i: number) => {
    if (!drag) return i
    const { from, to } = drag
    return i === from ? to : i > from && i <= to ? i - 1 : i < from && i >= to ? i + 1 : i
  }
  /** Where item i should be drawn while a drag is in progress. */
  const style = (i: number) => {
    if (!drag) return undefined
    const { from, dx, dy, rects } = drag
    if (i === from) return { translate: `${dx}px ${dy}px` }
    const slot = position(i)
    return { translate: `${rects[slot].x - rects[i].x}px ${rects[slot].y - rects[i].y}px` }
  }
  return { list, start, style, position, dragging: drag?.from ?? null, justDragged }
}
