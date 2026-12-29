/**
 * The output contract: every path and pixel size LaunchPack exports.
 * It mirrors the assets-bonfire-pizza and screenshots-bonfire-pizza folders exactly,
 * including quirks such as the comma in "1,024" and the fixed "0-white-" prefix.
 */
export interface LogoBox {
  /** Largest logo width and height, as fractions of the canvas. */
  w: number
  h: number
  cy: number
}
export interface FooterBox {
  w: number
  cy: number
}
export interface AssetSpec {
  path: string
  width: number
  height: number
  group: string
  logo: LogoBox
  footer?: FooterBox
  /** Written without an alpha channel, which the App Store requires for this icon. */
  opaque?: boolean
}

const icon = (path: string, size: number, group: string, logo: LogoBox, opaque = false): AssetSpec =>
  ({ path, width: size, height: size, group, logo, opaque })

const LAUNCHER: LogoBox = { w: 0.76, h: 0.833, cy: 0.49 }
const IOS_ICON: LogoBox = { w: 0.678, h: 0.743, cy: 0.488 }

const splash = (dpi: string, width: number, height: number, w: number, h: number, fw: number, fcy: number): AssetSpec => ({
  path: `Android_Splash_Screen/drawable-${dpi}/launch_screen.png`,
  width, height, group: 'Android splash screen',
  logo: { w, h, cy: 0.496 }, footer: { w: fw, cy: fcy },
})

export const ASSETS: AssetSpec[] = [
  icon('1,024-px-by-1024-px.png', 1024, 'Store graphics', { w: 0.521, h: 0.571, cy: 0.491 }),
  { path: '1,024-px-by-500-px.png', width: 1024, height: 500, group: 'Store graphics', logo: { w: 0.281, h: 0.634, cy: 0.489 } },
  icon('512-px-by-512-px-(Icon).png', 512, 'Store graphics', { w: 0.563, h: 0.619, cy: 0.489 }),
  ...([['mdpi', 48], ['hdpi', 72], ['xhdpi', 96], ['xxhdpi', 144], ['xxxhdpi', 192]] as const).flatMap(([dpi, size]) =>
    ['ic_launcher', 'ic_launcher_round'].map(name =>
      icon(`Android_App_Icon/mipmap-${dpi}/${name}.png`, size, 'Android app icon', LAUNCHER))),
  splash('mdpi', 320, 480, 0.478, 0.35, 0.444, 0.925),
  splash('hdpi', 480, 800, 0.44, 0.291, 0.396, 0.942),
  splash('xhdpi', 720, 1280, 0.335, 0.206, 0.404, 0.942),
  splash('xxhdpi', 960, 1600, 0.374, 0.246, 0.393, 0.939),
  splash('xxxhdpi', 1280, 1920, 0.314, 0.23, 0.362, 0.936),
  icon('iOS_app_icon/0-white-1024.png', 1024, 'iOS app icon', IOS_ICON, true),
  ...[20, 29, 40, 60].flatMap(pt => [2, 3].map(scale =>
    icon(`iOS_app_icon/0-white-${pt}@${scale}x.png`, pt * scale, 'iOS app icon', IOS_ICON))),
  {
    path: 'iOS_launch_screen/launch_screen.png', width: 1280, height: 1920, group: 'iOS launch screen',
    logo: { w: 0.366, h: 0.268, cy: 0.496 }, footer: { w: 0.362, cy: 0.936 },
  },
]

export type SizeKey = 'android' | 'ios55' | 'ios65' | 'ios67'
export interface ShotSize {
  key: SizeKey
  label: string
  width: number
  height: number
  /** Path of frame 0–4. The first iOS file carries no number. */
  path: (frame: number) => string
}
export const FRAME_COUNT = 5

const ios = (key: SizeKey, inches: string, width: number, height: number): ShotSize => ({
  key, label: `iPhone ${inches}″`, width, height,
  path: i => `ios-screen-shots/${inches}/${width}x${height}${i ? `_${i}` : ''}.png`,
})
export const SHOT_SIZES: ShotSize[] = [
  ios('ios67', '6.7', 1290, 2796),
  ios('ios65', '6.5', 1242, 2688),
  ios('ios55', '5.5', 1242, 2208),
  { key: 'android', label: 'Android', width: 360, height: 760, path: i => `android-screen-shots/android_ss_${i + 1}.png` },
]

/** The splash as it appears inside the phone in screenshot 1. */
export const PHONE_SPLASH: AssetSpec = {
  path: '', width: 1179, height: 2560, group: '',
  logo: { w: 0.503, h: 0.254, cy: 0.498 }, footer: { w: 0.53, cy: 0.956 },
}

export const slugify = (name: string) =>
  name.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
