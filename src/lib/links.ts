import { entriesFromQuery } from './pronouns/identity'
import type { Entries } from './pronouns/types'

/** pronouns.page usernames; also keeps paths like ../ out of API calls. */
export const USERNAME_PATTERN = /^[A-Za-z0-9._-]{1,64}$/

export function isValidUsername(value: string): boolean {
    return USERNAME_PATTERN.test(value) && !/^\.+$/.test(value)
}

/**
 * Names `/<name>` may autofill on the landing page. Anything with a dot is
 * refused so stray requests for files (`/apple-touch-icon.png`) still 404.
 */
export function isAutofillName(value: string): boolean {
    return value.length > 0 && value.length <= 64 && !value.includes('.')
}

/**
 * A name typed into a URL, first letter capitalized (`asher` -> `Asher`).
 * Only the first character changes, so `deShawn` keeps its inner capital,
 * and a leading accented letter is handled whole (`ásher` -> `Ásher`).
 */
export function capitalizeName(name: string): string {
    const [first = '', ...rest] = Array.from(name)
    return first.toLocaleUpperCase() + rest.join('')
}

/**
 * `pronouns=she+they`: one param, sets joined with `+`, slashes and colons left
 * readable. `+` reads back as a space, and parsePronounInput splits on
 * whitespace and never returns a value with whitespace, `+`, `&` or `,` in
 * it, so the join can't be ambiguous. '' when there is nothing to link.
 */
export function pronounQuery(values: string[]): string {
    const kept = values.map((v) => v.trim()).filter(Boolean)
    if (!kept.length) return ''
    const encoded = kept.map((v) =>
        encodeURIComponent(v).replaceAll('%2F', '/').replaceAll('%3A', ':'),
    )
    return `pronouns=${encoded.join('+')}`
}

/** `pronouns` are pronouns.page values, first one modeled, in one param. */
export function practiceLink(
    name: string,
    pronouns: string[],
    origin: string,
): string | null {
    const n = name.trim()
    const query = pronounQuery(pronouns)
    if (!n || !query) return null
    return `${origin}/practice/${encodeURIComponent(n)}?${query}`
}

/**
 * Reads /practice/<name>?pronouns=<pronouns> (or the older `p=`). The name
 * goes through entriesFromQuery too.
 */
export function entriesFromPracticePath(
    pathname: string,
    search: string,
): Entries | null {
    const raw = pathname.replace(/^\/practice\/?/, '').replace(/\/+$/, '')
    let name: string
    try {
        name = decodeURIComponent(raw)
    } catch {
        return null
    }
    if (!name.trim()) return null
    // Name first so a stray n= in the query never wins; the query parser
    // also rejoins a hand-typed `pronouns=xe&she`.
    return entriesFromQuery(
        `?${new URLSearchParams({ n: name })}&${search.replace(/^\?/, '')}`,
    )
}

export function cardLink(username: string, origin: string): string {
    return `${origin}/profile/${username}`
}

/** Accepts "name", "@name" or a pasted pronouns.page profile URL. */
export function normalizeUsername(input: string): string | null {
    const value = input
        .trim()
        .replace(/^https?:\/\/[^/]+\/+/i, '')
        .replace(/^@/, '')
        .replace(/\/+$/, '')
    return isValidUsername(value) ? value : null
}
