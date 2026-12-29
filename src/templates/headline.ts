import { GLASS_RATIO } from '../lib/phoneFrame'
import { FRAME_SCREENS, type Template } from './types'

export const headline: Template = {
  id: 'headline',
  name: 'Headline',
  description: 'Your text above the phone',
  hasHeadings: true,
  layout: (frame, { width: w, height: h }) => {
    const heading = { top: h * 0.05, bottom: h * 0.21 }
    const top = h * 0.25
    if (FRAME_SCREENS[frame].length === 2) {
      const screen = w * 0.42, cy = top + screen * GLASS_RATIO / 2
      return { heading, phones: [{ cx: w * 0.26, cy, screen }, { cx: w * 0.74, cy: cy + h * 0.06, screen }] }
    }
    const screen = w * 0.68
    return { heading, phones: [{ cx: w / 2, cy: top + screen * GLASS_RATIO / 2, screen }] }
  },
}

export const DEFAULT_HEADINGS = ['Welcome to our app', 'Sign in within seconds', 'Your favourites, one tap away', 'Make it just how you like it', 'Check out quickly and easily']
