import { describe, expect, it } from 'vitest'
import {
    DEFAULT_CONDENSE_OPTIONS,
    type HeaderState,
    INITIAL_HEADER_STATE,
    isPlainPrimaryClick,
    nextHeaderState,
    scrollBehaviorFor,
} from '../../src/lib/header'

const { threshold, tolerance } = DEFAULT_CONDENSE_OPTIONS
const MAX = 5000

function run(ys: number[], state: HeaderState = INITIAL_HEADER_STATE) {
    return ys.reduce((s, y) => nextHeaderState(s, y, MAX), state)
}

describe('nextHeaderState', () => {
    it('stays full size near the top, even scrolling down', () => {
        expect(run([10, 30, threshold]).condensed).toBe(false)
    })

    it('condenses once past the threshold and the tolerance', () => {
        const near = [threshold - 1, threshold + 1]
        expect(run(near).condensed).toBe(false)
        expect(run([...near, threshold - 1 + tolerance]).condensed).toBe(true)
    })

    it('expands on a scroll up of at least the tolerance', () => {
        const down = run([200, 400])
        expect(down.condensed).toBe(true)
        expect(run([400 - tolerance + 1], down).condensed).toBe(true)
        expect(run([400 - tolerance], down).condensed).toBe(false)
    })

    it('adds up slow one-pixel scrolling', () => {
        const ys = Array.from({ length: 40 }, (_, i) => 100 + i)
        expect(run(ys).condensed).toBe(true)
    })

    it('ignores rubber-banding past the bottom', () => {
        const down = run([200, MAX])
        expect(run([MAX + 80, MAX], down).condensed).toBe(true)
    })

    it('always expands back at the top', () => {
        expect(run([0], run([200, 400])).condensed).toBe(false)
    })
})

describe('isPlainPrimaryClick', () => {
    const plain = {
        button: 0,
        metaKey: false,
        ctrlKey: false,
        shiftKey: false,
        altKey: false,
    }

    it('is true only for an unmodified left click', () => {
        expect(isPlainPrimaryClick(plain)).toBe(true)
        expect(isPlainPrimaryClick({ ...plain, button: 1 })).toBe(false)
        expect(isPlainPrimaryClick({ ...plain, metaKey: true })).toBe(false)
        expect(isPlainPrimaryClick({ ...plain, ctrlKey: true })).toBe(false)
    })
})

describe('scrollBehaviorFor', () => {
    it('jumps with reduced motion and glides without', () => {
        expect(scrollBehaviorFor(true)).toBe('auto')
        expect(scrollBehaviorFor(false)).toBe('smooth')
    })
})
