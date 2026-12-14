import type { RenderedLine, RenderedScene } from './render'

/** One thing that happens in a scene, in order. No DOM, no timers. */
export type Step =
    | { kind: 'friend'; line: RenderedLine; firstInRun: boolean; delay: number }
    | { kind: 'turn'; line: RenderedLine }

/** How long a friend "types" before a bubble: 600 + 25 ms a character, 0.8 to 1.8 s. */
export function typingDelay(text: string): number {
    return Math.min(1800, Math.max(800, 600 + 25 * text.length))
}

/** The longest the compose bar takes to type a line, in ms. */
export const COMPOSE_MAX = 2400

/**
 * Each character of the visitor's line with the pause (ms) before it of the visitor's line appears in the
 * compose bar, like a person typing: 30 to 70 ms a key, longer after a word
 * or a comma and longer still after a sentence, plus the odd hitch. Scaled
 * down so a long line still finishes within COMPOSE_MAX.
 */
export function composeDelays(
    text: string,
    rng: () => number = Math.random,
): Array<{ char: string; delay: number }> {
    const chars = Array.from(text)
    const delays = chars.map((_, i) => {
        const prev = chars[i - 1] ?? ''
        let ms = 30 + rng() * 40
        if (/[.!?]/.test(prev)) ms += 220
        else if (/[,;:)]/.test(prev)) ms += 140
        else if (prev === ' ') ms += 40 + rng() * 60
        // A hitch now and then: rethinking a word mid-thought.
        if (rng() < 0.04) ms += 180 + rng() * 220
        return ms
    })
    const total = delays.reduce((a, b) => a + b, 0)
    const scale = total > COMPOSE_MAX ? COMPOSE_MAX / total : 1
    return chars.map((char, i) => ({
        char,
        delay: Math.round((delays.at(i) ?? 0) * scale),
    }))
}

/** A visitor line waits for Send; friend lines carry their typing delay. */
export function stepsFor(scene: RenderedScene): Step[] {
    return scene.lines.map((line, i): Step => {
        if (line.from === 'me') return { kind: 'turn', line }
        return {
            kind: 'friend',
            line,
            // The sender's name shows above the first bubble of a run.
            firstInRun: scene.lines[i - 1]?.from !== line.from,
            delay: typingDelay(line.text),
        }
    })
}

/** The avatar letter: first character (not UTF-16 unit), uppercased. */
export function initial(name: string): string {
    return (Array.from(name.trim())[0] ?? '').toUpperCase()
}

export function endMessage(name: string | null): string {
    return name
        ? `That's it. You're ready to talk about ${name}.`
        : "That's it. You're ready."
}
