import { describe, expect, it } from 'vitest'
import * as k from '../src/core/kinematics'
import { dim, text } from '../src/engines/blf/facts'

const bore = dim('bore')
const stroke = dim('stroke')
const rod = dim('rod-length')
const r = stroke / 2
const order = k.parseFiringOrder(text('firing-order'))

describe('engine size', () => {
  it('bore, stroke and four cylinders give 1598 cc', () => {
    expect(Math.abs(k.displacementCc(bore, stroke, 4) - dim('displacement'))).toBeLessThan(1)
    expect(dim('displacement')).toBe(1598)
  })
  it('12:1 leaves 36.3 cc above each piston', () => {
    expect(Math.abs(k.clearanceCc(bore, stroke, dim('compression')) - 36.3)).toBeLessThan(0.1)
  })
})

describe('piston motion', () => {
  it('travels exactly one stroke', () => {
    expect(k.pistonDrop(180, r, rod)).toBeCloseTo(86.9, 9)
    expect(k.pistonDrop(0, r, rod)).toBeCloseTo(0, 9)
  })
  it('has moved more than half the stroke at 90 degrees', () => {
    expect(k.pistonDrop(90, r, rod)).toBeGreaterThan(stroke / 2)
  })
  it('keeps the rod length constant at every degree', () => {
    for (let d = 0; d < 720; d++) {
      const a = (d * Math.PI) / 180
      const dy = k.pinHeight(d, r, rod) - r * Math.cos(a)
      expect(Math.hypot(r * Math.sin(a), dy)).toBeCloseTo(rod, 9)
    }
  })
  it('moves 1 with 4, and 2 with 3, half a turn apart', () => {
    for (let d = 0; d < 720; d += 7) {
      const h = [1, 2, 3, 4].map((c) => k.pinHeight(k.cycleAngle(d, c, order), r, rod))
      expect(h[0]).toBeCloseTo(h[3]!, 9)
      expect(h[1]).toBeCloseTo(h[2]!, 9)
      expect(h[1]).toBeCloseTo(k.pinHeight(d + 180, r, rod), 9)
    }
  })
})

describe('cycle', () => {
  it('fires 1, 3, 4, 2 at 180 degree steps', () => {
    expect(order).toEqual([1, 3, 4, 2])
    expect(order.map((c) => k.firingAngle(c, order))).toEqual([0, 180, 360, 540])
    for (const c of order) {
      const at = k.firingAngle(c, order)
      expect(k.strokeOf(at + 1, c, order)).toBe('power')
      expect(k.strokeOf(at - 1, c, order)).toBe('compression')
    }
  })
  it('has each cylinder on a different stroke', () => {
    for (let d = 0; d < 720; d++) {
      expect(new Set([1, 2, 3, 4].map((c) => k.strokeOf(d, c, order))).size).toBe(4)
    }
  })
  it('turns the camshaft at exactly half crank speed', () => {
    for (let d = 0; d <= 720; d++) expect(k.camAngle(d)).toBe(d / 2)
    expect(k.camAngle(100, 20)).toBe(70)
  })
})

describe('chain', () => {
  it('has not drifted after 1,000 turns', () => {
    const teeth = 23
    const links = 120
    for (const extra of [0, 1, 77.5, 359]) {
      const after = k.linkPosition(5, extra + 360 * 1000, teeth, links)
      const expected = k.wrap(5 + (extra * teeth) / 360 + ((1000 * teeth) % links), links)
      expect(after).toBeCloseTo(expected, 8)
    }
  })
})

describe('display speed', () => {
  it('shows real time while the movement is small', () => {
    expect(k.displayStep(60, 1 / 60, 30)).toEqual({ degrees: 6, slowdown: 1 })
  })
  it('never draws more than the limit and says how slow it is', () => {
    const s = k.displayStep(3000, 1 / 60, 30)
    expect(s.degrees).toBe(30)
    expect(s.slowdown).toBeCloseTo(10, 9)
  })
})
