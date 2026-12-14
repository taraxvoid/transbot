import { describe, expect, it } from 'vitest'
import {
    PLACEHOLDER_NAMES,
    placeholderName,
} from '../../src/lib/placeholder-names'

describe('placeholderName', () => {
    it('picks from the list, first to last', () => {
        expect(placeholderName(() => 0)).toBe(PLACEHOLDER_NAMES[0])
        expect(placeholderName(() => 0.9999)).toBe(PLACEHOLDER_NAMES.at(-1))
    })

    it('keeps the list short, plain and unique', () => {
        expect(new Set(PLACEHOLDER_NAMES).size).toBe(PLACEHOLDER_NAMES.length)
        for (const name of PLACEHOLDER_NAMES) {
            expect(name).toMatch(/^\S{2,12}$/)
        }
    })
})
