import type { PhonePlacement } from '../lib/phoneFrame'
import type { ShotSize } from '../lib/manifest'

/** Which uploaded screens (by order) each of the five frames shows, left to right. */
export const FRAME_SCREENS = [[0], [1, 2], [3], [4], [5]]
export const SCREEN_COUNT = 6

export interface FrameLayout {
  /** One placement per entry in FRAME_SCREENS for this frame, in pixels at the given size. */
  phones: PhonePlacement[]
  /** Vertical band reserved for heading text, in pixels. */
  heading?: { top: number; bottom: number }
}

export interface Template {
  id: string
  name: string
  description: string
  hasHeadings?: boolean
  layout: (frame: number, size: ShotSize) => FrameLayout
}
