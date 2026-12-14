import {
    FORM_KEYS,
    type FormKey,
    type Forms,
    type Pronunciations,
} from '../pronouns/types'

/** Who the chat is about, already resolved from the identity. */
export type Person = {
    /** Preferred name, or null for the "our friend" fallback. */
    name: string | null
    forms: Forms
    plural: boolean
    /** "xe/xem" for a pronoun set; absent for a name-only person. */
    label?: string
    /** IPA for this set's forms, if pronouns.page has any. */
    pronunciations?: Pronunciations
    /** Other yes sets, each used in some scenes instead of the primary. */
    secondary?: Person[]
}

export const NO_NAME = 'our friend'

const SLOT = /\{([^{}]+)\}/g
const SENTENCE_START = /(^|[.!?]\s+)$/

export function capitalize(text: string): string {
    return text.charAt(0).toUpperCase() + text.slice(1)
}

function isFormKey(key: string): key is FormKey {
    return (FORM_KEYS as readonly string[]).includes(key)
}

/** The slots a template uses, in order, without braces. */
export function slotsIn(template: string): string[] {
    return [...template.matchAll(SLOT)].map((m) => m[1])
}

/** Picks the set for one pronoun slot. Defaults to the person's primary set. */
export type SetPicker = () => Person

/**
 * Fills `{name}`, the five form keys and `{singular|plural}` verb pairs.
 * Each form slot asks `pick` for a set, so a person with several sets can get
 * a different one at every slot. A verb pair agrees with the subject right
 * after it ("{does|do} {pronoun_subject}"), else the last subject before it,
 * else the primary set. A slot at the start of a sentence is capitalized.
 */
export function fill(
    template: string,
    person: Person,
    pick: SetPicker = () => person,
): string {
    const matches = [...template.matchAll(SLOT)]
    // First pass: choose a set for every form slot, so a verb pair can look
    // ahead to the subject it goes with.
    const chosen = matches.map((m) => (isFormKey(m[1]) ? pick() : null))
    const values = matches.map((m, i) => {
        const slot = m[1]
        if (slot === 'name') return person.name ?? NO_NAME
        const set = chosen[i]
        if (set && isFormKey(slot)) return set.forms[slot]
        const pair = slot.split('|')
        if (pair.length === 2 && pair[0] && pair[1]) {
            return agreeWith(matches, chosen, i, template, person).plural
                ? pair[1]
                : pair[0]
        }
        throw new Error(`Unknown template slot {${slot}}`)
    })
    let out = ''
    let last = 0
    matches.forEach((match, i) => {
        const start = match.index ?? 0
        out += template.slice(last, start)
        out += SENTENCE_START.test(out) ? capitalize(values[i]) : values[i]
        last = start + match[0].length
    })
    return out + template.slice(last)
}

function agreeWith(
    matches: RegExpMatchArray[],
    chosen: Array<Person | null>,
    i: number,
    template: string,
    person: Person,
): Person {
    const next = matches[i + 1]
    if (next?.[1] === 'pronoun_subject') {
        const end = (matches[i].index ?? 0) + matches[i][0].length
        const between = template.slice(end, next.index ?? 0)
        if (/^\s*$/.test(between)) return chosen[i + 1] ?? person
    }
    for (let j = i - 1; j >= 0; j--) {
        if (matches[j][1] === 'pronoun_subject') return chosen[j] ?? person
    }
    return person
}
