import { GLASS_RATIO } from '../lib/phoneFrame'
import { FRAME_SCREENS, type Template } from './types'

export const straight: Template = {
  id: 'straight',
  name: 'Straight',
  description: 'Upright, centred phones',
  layout: (frame, { width: w, height: h }) => {
    if (FRAME_SCREENS[frame].length === 2) {
      const screen = Math.min(w * 0.42, h * 0.8 / GLASS_RATIO)
      return { phones: [{ cx: w * 0.26, cy: h * 0.5, screen }, { cx: w * 0.74, cy: h * 0.5, screen }] }
    }
    return { phones: [{ cx: w / 2, cy: h / 2, screen: Math.min(w * 0.76, h * 0.86 / GLASS_RATIO) }] }
  },
}
