import { describe, expect, it } from 'vitest'
import {
    COMPOSE_MAX,
    composeDelays,
    endMessage,
    initial,
    stepsFor,
    typingDelay,
} from '../../src/lib/scenes/playback'
import type { RenderedScene } from '../../src/lib/scenes/render'

describe('composeDelays', () => {
    it('gives one pause per character, longer after a sentence or word', () => {
        const delays = composeDelays('Hi. ok go', () => 0.5).map((s) => s.delay)
        expect(delays).toHaveLength(9)
        // "o" after ". " waits longer than "i" after "H".
        expect(delays[1]).toBe(50)
        expect(delays[3]).toBe(270)
        expect(delays[4]).toBeGreaterThan(delays[1])
    })

    it('adds the odd hitch', () => {
        expect(composeDelays('ab', () => 0)[1]?.delay).toBe(210)
    })

    it('finishes a long line within COMPOSE_MAX', () => {
        const total = composeDelays('x'.repeat(400), () => 0.5).reduce(
            (sum, s) => sum + s.delay,
            0,
        )
        expect(total).toBeLessThanOrEqual(COMPOSE_MAX + 400)
    })

    it('counts characters, not UTF-16 units', () => {
        expect(composeDelays('ñ😀', () => 0.5).map((s) => s.char)).toEqual([
            'ñ',
            '😀',
        ])
    })
})

describe('typingDelay', () => {
    it('clamps 600 + 25 per character to 800..1800', () => {
        expect(typingDelay('')).toBe(800)
        expect(typingDelay('x'.repeat(20))).toBe(1100)
        expect(typingDelay('x'.repeat(100))).toBe(1800)
    })
})

describe('stepsFor', () => {
    it('turns me lines into turns and marks the first bubble of each run', () => {
        const scene: RenderedScene = {
            id: 's',
            group: 'G',
            lines: [
                { from: 'a', sender: 'Alex', text: 'one' },
                { from: 'a', sender: 'Alex', text: 'two' },
                { from: 'b', sender: 'Maya', text: 'three' },
                { from: 'me', sender: 'You', text: 'four' },
                { from: 'a', sender: 'Alex', text: 'five' },
            ],
        }
        expect(
            stepsFor(scene).map((s) =>
                s.kind === 'friend'
                    ? `${s.line.text}:${s.firstInRun}`
                    : `turn:${s.line.text}`,
            ),
        ).toEqual([
            'one:true',
            'two:false',
            'three:true',
            'turn:four',
            'five:true',
        ])
    })

    it('gives each friend step its typing delay', () => {
        const scene: RenderedScene = {
            id: 's',
            group: 'G',
            lines: [{ from: 'a', sender: 'Alex', text: 'x'.repeat(20) }],
        }
        const [step] = stepsFor(scene)
        expect(step.kind === 'friend' && step.delay).toBe(1100)
    })
})

describe('initial', () => {
    it('takes the first letter, uppercased, accents included', () => {
        expect(initial('alex')).toBe('A')
        expect(initial('Ömer')).toBe('Ö')
    })
})

describe('endMessage', () => {
    it('names the person, or leaves the name out', () => {
        expect(endMessage('Tara')).toBe(
            "That's it. You're ready to talk about Tara.",
        )
        expect(endMessage(null)).toBe("That's it. You're ready.")
    })
})
