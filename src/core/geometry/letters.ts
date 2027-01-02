import { bar, join, type Outline, type Point } from './outline'

const arc = (u: number, v: number, a: number, b: number, from: number, to: number, n = 9): Point[] =>
  Array.from({ length: n + 1 }, (_, i): Point => {
    const t = ((from + ((to - from) * i) / n) * Math.PI) / 180
    return [u + a * Math.cos(t), v + b * Math.sin(t)]
  })
/** Strokes of each sign in a box of 0.6 by 1 */
const signs: Record<string, readonly Point[][]> = {
  V: [[[0, 1], [0.3, 0], [0.6, 1]]],
  R: [[[0, 0], [0, 1], [0.3, 1], ...arc(0.33, 0.75, 0.25, 0.25, 90, -90), [0, 0.5]], [[0.3, 0.5], [0.6, 0]]],
  T: [[[0, 1], [0.6, 1]], [[0.3, 1], [0.3, 0]]],
  F: [[[0.55, 1], [0, 1], [0, 0]], [[0, 0.52], [0.48, 0.52]]],
  S: [[...arc(0.3, 0.75, 0.27, 0.25, 20, 270), ...arc(0.3, 0.25, 0.29, 0.25, 90, -160)]],
  I: [[[0.3, 0], [0.3, 1]]],
  '0': [arc(0.3, 0.5, 0.28, 0.5, 0, 360, 20)],
  '1': [[[0.1, 0.8], [0.35, 1], [0.35, 0]]],
  '2': [[...arc(0.3, 0.72, 0.28, 0.28, 170, -35), [0, 0], [0.6, 0]]],
  '3': [[...arc(0.28, 0.76, 0.26, 0.24, 150, -90), ...arc(0.28, 0.26, 0.3, 0.26, 90, -150)]],
  '6': [[...arc(0.42, 0.62, 0.42, 0.4, 75, 180), ...arc(0.3, 0.29, 0.29, 0.29, 180, 540, 18)]],
  '.': [[[0.1, 0.02], [0.1, 0.03]]],
  ' ': [],
}
const width = (c: string) => (c === '.' ? 0.3 : c === ' ' ? 0.4 : c === 'I' ? 0.55 : 0.85)
/** Plain text made of round strokes, centred on a point. Never used for a logo. */
export function letters(text: string, height: number, stroke: number, [u, v]: Point = [0, 0]): { shape: Outline; width: number } {
  const all = [...text].reduce((n, c) => n + width(c), 0) - 0.25
  let at = -all / 2
  const bars: Outline[] = []
  for (const c of text) {
    for (const line of signs[c]!) for (let i = 1; i < line.length; i++) {
      const [a, b] = [line[i - 1]!, line[i]!]
      bars.push(bar([u + (at + a[0]) * height, v + (a[1] - 0.5) * height], [u + (at + b[0]) * height, v + (b[1] - 0.5) * height], stroke / 2))
    }
    at += width(c)
  }
  return { shape: join(...bars), width: all * height }
}
