import {
    capitalizeName,
    cardLink,
    normalizeUsername,
    practiceLink,
} from '../lib/links'
import { placeholderName } from '../lib/placeholder-names'
import { getPronouns } from '../lib/pronouns/client'
import { summarize } from '../lib/pronouns/identity'
import { needsLookup } from '../lib/pronouns/parse'
import type { Identity } from '../lib/pronouns/types'
import { pronounPicker } from './picker'

type Lookup =
    | { kind: 'found'; identity: Identity }
    | { kind: 'not-found' }
    | { kind: 'error' }

function byId<T extends HTMLElement>(id: string): T {
    const node = document.getElementById(id)
    if (!node) throw new Error(`#${id} is missing`)
    return node as T
}

const cardForm = byId<HTMLFormElement>('card-form')
const username = byId<HTMLInputElement>('username')
const cardResult = byId('card-result')
const builder = byId<HTMLFormElement>('builder')
const builderName = byId<HTMLInputElement>('b-name')
const nameReroll = byId<HTMLButtonElement>('b-name-reroll')
const builderPicker = pronounPicker('b')
const pronounsFieldset = byId('b-pronouns')
const pronounsError = byId('b-pronouns-error')
const builderStatus = byId('builder-status')

// A different example name each visit; the server renders the first one.
// Left empty, the name field submits this example name.
builderName.placeholder = placeholderName()

nameReroll.addEventListener('click', () => {
    const current = builderName.placeholder
    let next = placeholderName()
    // Always a different name, so each click visibly changes it.
    while (next === current) next = placeholderName()
    builderName.placeholder = next
    // A typed name hid the example; clear it so the new one shows and is used.
    if (builderName.value) {
        builderName.value = ''
        builderEdited()
    }
})

// /<name> redirects to /?name=<name>: fill the builder's name from it.
const nameParam = new URLSearchParams(window.location.search).get('name')
if (nameParam?.trim()) {
    builderName.value = capitalizeName(nameParam.trim().slice(0, 64))
}

const CHECKING = 'Checking pronouns.page...'

/** Shows `message` on a field, or clears it when `message` is empty. */
function setError(
    field: HTMLElement,
    error: HTMLElement,
    message: string,
): void {
    if (error.textContent !== message) error.textContent = message
    // aria-invalid isn't allowed on a fieldset; its error is in its
    // aria-describedby instead.
    if (!(field instanceof HTMLInputElement)) return
    if (message) field.setAttribute('aria-invalid', 'true')
    else field.removeAttribute('aria-invalid')
}

/** Goes to a link just made here. */
function goTo(href: string): void {
    const url = new URL(href, window.location.origin)
    window.location.assign(url)
}

async function readCard(res: Response): Promise<Lookup> {
    if (res.status === 404) return { kind: 'not-found' }
    if (!res.ok) return { kind: 'error' }
    const body = (await res.json()) as { identity: Identity }
    return { kind: 'found', identity: body.identity }
}

/** Never rejects: a network or parse failure is an 'error' lookup. */
async function fetchCard(name: string): Promise<Lookup> {
    const res = await fetch(`/api/card/${encodeURIComponent(name)}`).catch(
        () => null,
    )
    if (!res) return { kind: 'error' }
    return readCard(res).catch((): Lookup => ({ kind: 'error' }))
}

function lookupProblem(lookup: Lookup): string | null {
    if (lookup.kind === 'not-found') {
        return "We couldn't find that card yet. Cards show up once they're saved on pronouns.page."
    }
    if (lookup.kind === 'error') {
        return "Couldn't reach pronouns.page. Try again in a moment."
    }
    if (summarize(lookup.identity).nothingToTeach) {
        return "Found your card, but nothing on it is marked yes yet, so there's nothing to teach. Mark a name or pronouns as yes on pronouns.page, then try again."
    }
    return null
}

/**
 * Each submit and each edit bumps its form's run, so a lookup that finishes
 * after the fields changed is dropped instead of redirecting with old values.
 */
let cardRun = 0

async function submitCard(run: number): Promise<void> {
    const raw = username.value.trim()
    const name = normalizeUsername(raw)
    if (!name) {
        setError(
            username,
            cardResult,
            raw
                ? "That doesn't look like a pronouns.page username. Use letters, numbers, dots, dashes or underscores."
                : 'Enter your pronouns.page username or profile link.',
        )
        username.focus()
        return
    }
    setError(username, cardResult, '')
    cardResult.textContent = CHECKING
    const problem = lookupProblem(await fetchCard(name))
    if (run !== cardRun) return
    if (problem) {
        setError(username, cardResult, problem)
        username.focus()
        return
    }
    goTo(cardLink(name, window.location.origin))
}

cardForm.addEventListener('submit', (event) => {
    event.preventDefault()
    const run = ++cardRun
    submitCard(run).catch(() => {
        if (run === cardRun) {
            setError(username, cardResult, 'Something went wrong. Try again.')
        }
    })
})

username.addEventListener('input', () => {
    cardRun++
    setError(username, cardResult, '')
})

type Known = 'found' | 'not-found'

/** Typed values pronouns.page has answered for. Errors aren't kept. */
const known = new Map<string, Known>()

async function checkPronoun(value: string): Promise<Known | 'error'> {
    const cached = known.get(value)
    if (cached) return cached
    // Only the pronoun value goes to pronouns.page, never the name.
    const result = await getPronouns(value)
    if (!result.ok && result.reason === 'error') return 'error'
    const answer = result.ok ? 'found' : 'not-found'
    known.set(value, answer)
    return answer
}

let builderRun = 0

async function submitBuilder(run: number): Promise<void> {
    builderStatus.textContent = ''
    // The first one is the one practiced.
    const pronouns = builderPicker.values()
    // An empty name field uses the example name it shows.
    const name = builderName.value.trim() || builderName.placeholder
    setError(
        pronounsFieldset,
        pronounsError,
        pronouns.length
            ? ''
            : 'Pick at least one, or type them under Custom pronouns.',
    )
    if (!pronouns.length) {
        pronounsFieldset.querySelector<HTMLInputElement>('input')?.focus()
        return
    }
    const link = practiceLink(name, pronouns, window.location.origin)
    if (!link) return
    // A link is only made for pronouns pronouns.page has: no guessing.
    const toCheck = pronouns.filter(needsLookup)
    if (toCheck.length) {
        builderStatus.textContent = CHECKING
        // Each answer stays paired with its value, so no index lookups.
        const results = await Promise.all(
            toCheck.map((value) =>
                checkPronoun(value).then((answer) => ({ value, answer })),
            ),
        )
        if (run !== builderRun) return
        builderStatus.textContent = ''
        const missing = results
            .filter((r) => r.answer === 'not-found')
            .map((r) => r.value)
        if (missing.length) {
            const quoted = missing.map((v) => `"${v}"`).join(' or ')
            setError(
                pronounsFieldset,
                pronounsError,
                `pronouns.page doesn't have ${quoted} yet. You can write out all five forms, like ae/aer/aer/aers/aerself.`,
            )
            byId('b-other').focus()
            return
        }
        if (results.some((r) => r.answer === 'error')) {
            builderStatus.textContent =
                "Couldn't reach pronouns.page to check those pronouns. Try again in a moment."
            return
        }
    }
    goTo(link)
}

builder.addEventListener('submit', (event) => {
    event.preventDefault()
    const run = ++builderRun
    submitBuilder(run).catch(() => {
        if (run === builderRun) {
            builderStatus.textContent = 'Something went wrong. Try again.'
        }
    })
})

function builderEdited(): void {
    // An edit makes any lookup in flight stale.
    builderRun++
    if (builderStatus.textContent === CHECKING) builderStatus.textContent = ''
}

builderName.addEventListener('input', builderEdited)
builderPicker.onChange(() => {
    builderEdited()
    if (builderPicker.values().length) {
        setError(pronounsFieldset, pronounsError, '')
    }
})
