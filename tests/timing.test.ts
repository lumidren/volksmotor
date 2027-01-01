import { describe, expect, it } from 'vitest'
import { chainLinksMoved, linkPosition } from '../src/core/kinematics'
import { timing as T, toothPhase } from '../src/engines/blf/build/timingLayout'

describe('timing drive', () => {
  it('turns the camshafts at exactly half speed', () => {
    expect(T.camTeeth).toBe(2 * T.crankTeeth)
  })
  it('has a chain with a whole number of links that is exactly as long as its path', () => {
    expect(Number.isInteger(T.links)).toBe(true)
    expect(T.links % 2).toBe(0)
    expect(T.path.length).toBeCloseTo(T.links * T.pitch, 6)
  })
  it('moves the chain at the pitch speed of every wheel', () => {
    const chain = chainLinksMoved(360, T.crankTeeth) * T.pitch
    expect(chain).toBeCloseTo(2 * Math.PI * T.crankRadius, 9)
    expect(chain).toBeCloseTo(Math.PI * T.camRadius, 9)
  })
  it('has not drifted after 1,000 turns', () => {
    const turns = (1000 * T.crankTeeth) % T.links
    for (let i = 0; i < T.links; i += 13) expect(linkPosition(i, 360_000, T.crankTeeth, T.links)).toBeCloseTo((i + turns) % T.links, 6)
  })
  it('keeps every sprocket tooth between two chain pins while it turns', () => {
    for (const [centre, radius, teeth, ratio] of [[[0, 0], T.crankRadius, T.crankTeeth, 1], [T.inlet, T.camRadius, T.camTeeth, 0.5], [T.exhaust, T.camRadius, T.camTeeth, 0.5]] as const) {
      const phase = toothPhase(centre, radius, teeth)
      for (let d = 0; d < 720; d += 37) {
        const moved = chainLinksMoved(d, T.crankTeeth) * T.pitch
        for (let i = 0; i < T.links; i++) {
          const { point } = T.path.at(i * T.pitch + moved)
          if (Math.abs(Math.hypot(point[0] - centre[0], point[1] - centre[1]) - radius) > 1e-6) continue
          const angle = Math.atan2(point[0] - centre[0], point[1] - centre[1])
          const teethAway = ((angle - phase - (d * ratio * Math.PI) / 180) * teeth) / (2 * Math.PI)
          expect(Math.abs(teethAway - Math.floor(teethAway) - 0.5)).toBeLessThan(1e-6)
        }
      }
    }
  })
})
