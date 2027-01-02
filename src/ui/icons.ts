/** Simple line drawings for the buttons, made here in code. Each stands beside its name. */
const paths = {
  car: 'M3 14h18M5 14l1.6-5.2A2 2 0 0 1 8.5 7.4h7a2 2 0 0 1 1.9 1.4L19 14v4h-2.5v-1.6h-9V18H5z M7.6 14v0 M16.4 14v0',
  alone: 'M5 9h10v9H5z M8 9V6h6v3 M15 12h3v4h-3 M3 11v5',
  glass: 'M4 8V5a1 1 0 0 1 1-1h3 M16 4h3a1 1 0 0 1 1 1v3 M20 16v3a1 1 0 0 1-1 1h-3 M8 20H5a1 1 0 0 1-1-1v-3 M12 8.4a3.6 3.6 0 1 0 0 7.2 3.6 3.6 0 0 0 0-7.2z',
  cut: 'M12 3v18 M12 6H6a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h6 M15 6h1 M19 7v2 M19 12v2 M19 17l-1 1 M15 18h1',
  apart: 'M9.5 9.5h5v5h-5z M12 6.5V3m0 0L10.3 4.700M12 3l1.700 1.700 M12 17.500V21m0 0-1.700-1.700M12 21l1.700-1.700 M6.500 12H3m0 0 1.700-1.700M3 12l1.700 1.700 M17.500 12H21m0 0-1.700-1.700M21 12l-1.700 1.700',
  flows: 'M3 8c3-3 6 3 9 0s6-3 9 0 M3 13c3-3 6 3 9 0s6-3 9 0 M3 18c3-3 6 3 9 0s6-3 9 0',
  engines: 'M4 5h7v6H4z M13 5h7v6h-7z M4 13h7v6H4z M13 13h7v6h-7z',
  parts: 'M5 6h.01 M9 6h10 M5 12h.01 M9 12h10 M5 18h.01 M9 18h10',
  data: 'M5 20V10 M12 20V4 M19 20v-7',
  sound: 'M4 10v4h3.500L12 18V6L7.500 10z M15.500 9a4.200 4.200 0 0 1 0 6 M18 6.500a7.800 7.800 0 0 1 0 11',
  mute: 'M4 10v4h3.500L12 18V6L7.500 10z M16 10l4.500 4.500 M20.500 10 16 14.500',
  view: 'M3 12s3.300-6 9-6 9 6 9 6-3.300 6-9 6-9-6-9-6z M12 9.500a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5z',
  more: 'M4 7h9 M17 7h3 M15 5v4 M4 17h3 M11 17h9 M9 15v4',
  full: 'M4 9V4h5 M15 4h5v5 M20 15v5h-5 M9 20H4v-5',
  close: 'M6 6l12 12 M18 6 6 18',
  down: 'M7 10l5 5 5-5',
  tour: 'M6 20V5 M6 5h10l-2 3.500 2 3.500H6',
  light: 'M12 3v2 M5.600 5.600 7 7 M18.400 5.600 17 7 M9 17.500h6 M10 20.500h4 M12 7.500a4.500 4.500 0 0 0-2.700 8.100v1.900h5.400v-1.900A4.500 4.500 0 0 0 12 7.500z',
  keys: 'M4 7h16v10H4z M7.500 10.500h.01 M11 10.500h.01 M14.500 10.500h.01 M8.500 14h7',
  before: 'M14.500 6.500 9 12l5.500 5.500',
  after: 'M9.500 6.500 15 12l-5.500 5.500',
} as const
export type IconName = keyof typeof paths

export function icon(name: IconName): SVGElement {
  const ns = 'http://www.w3.org/2000/svg'
  const svg = document.createElementNS(ns, 'svg')
  for (const [k, v] of Object.entries({ viewBox: '0 0 24 24', class: 'icon', 'aria-hidden': 'true' })) svg.setAttribute(k, v)
  const path = document.createElementNS(ns, 'path')
  path.setAttribute('d', paths[name])
  svg.append(path)
  return svg
}
