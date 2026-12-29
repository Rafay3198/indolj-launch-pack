import type { SizeKey } from '../lib/manifest'
import type { Template } from './types'

type Row = [cx: number, cy: number, screen: number, rotate?: number]

/** Pixel positions measured from the screenshots-bonfire-pizza reference files. */
const POSITIONS: Record<SizeKey, Row[][]> = {
  ios67: [
    [[626.5, 1379.5, 984]],
    [[417, 1797.8, 708, -17], [971.9, 942.4, 623, -16]],
    [[638.5, 1793, 1031]],
    [[638, 1431, 844]],
    [[647, 1384.5, 875, -16]],
  ],
  ios65: [
    [[608, 1349.5, 922]],
    [[399.2, 1700.9, 708, -17], [950.5, 840.6, 620, -16]],
    [[628.5, 1681, 1025]],
    [[600, 1334, 844]],
    [[604.4, 1404.6, 875, -16]],
  ],
  ios55: [
    [[595, 1087.5, 838]],
    [[440.2, 1395.9, 612, -17], [921.3, 657, 540, -16]],
    [[610, 1339, 942]],
    [[646, 1109, 780]],
    [[589.4, 1108.9, 875, -16]],
  ],
  android: [
    [[176.5, 385, 263]],
    [[93.5, 496.3, 207, -17], [257.2, 245.6, 184, -16]],
    [[178, 497, 267]],
    [[167.5, 384.5, 252]],
    [[177.8, 386.2, 257, -16]],
  ],
}

export const bonfire: Template = {
  id: 'bonfire',
  name: 'Bonfire',
  description: 'Mixed straight and tilted phones',
  layout: (frame, size) => ({
    phones: POSITIONS[size.key][frame].map(([cx, cy, screen, rotate]) => ({ cx, cy, screen, rotate })),
  }),
}
