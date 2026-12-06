import { modeledSet, setLabel } from '../lib/pronouns/identity'
import type { Identity } from '../lib/pronouns/types'
import { chatPerson } from '../lib/scenes/render'
import type { Person } from '../lib/scenes/template'
import { mountChat } from './chat-ui'
import { el } from './dom'
import { endShare, shareBar } from './share'

export function mountPractice(
    root: HTMLElement,
    identity: Identity,
    rng: () => number = Math.random,
): void {
    const name = identity.names.preferred
    const person = chatPerson(identity)
    // Near the top for everyone, creator or visitor, with the URL as is.
    const children: Node[] = [
        el('h1', {}, heading(identity, person)),
        shareBar(window.location.href),
    ]
    if (identity.askMe) children.push(askMeNote(name, identity.askMe))
    const forms = person ? formsBox(identity, person) : null
    if (forms) children.push(forms.box)
    const chat = person ? el('div', { class: 'chat-mount' }) : null
    if (chat) children.push(chat)
    root.replaceChildren(...children)
    if (chat && person) {
        mountChat(chat, person, {
            reduceMotion: window.matchMedia('(prefers-reduced-motion: reduce)')
                .matches,
            rng,
            onScene: forms?.show,
            // The URL the visitor is already on, as is.
            endExtra: () => endShare(window.location.href),
        })
    }
}

/** Every yes pronoun set, primary first. Name sets don't count. */
function usedLabels(identity: Identity): string[] {
    const modeled = modeledSet(identity)
    if (!modeled) return []
    return identity.sets
        .filter((s) => s.opinion === 'yes' && s.kind !== 'name')
        .map((s) => s.label)
}

/** "Sam uses xe/xem and she/her": who the page is about and what to call them. */
function heading(identity: Identity, person: Person | null): string {
    const name = person?.name ?? identity.names.preferred
    const pronouns = person ? usedLabels(identity).join(' and ') : ''
    if (!name) return pronouns ? `Practice ${pronouns}` : 'Practice'
    if (!person) return name
    return pronouns ? `${name} uses ${pronouns}` : `${name} uses no pronouns`
}

/** Other names and the sets the cheat sheet doesn't already list. */
function alsoFine(identity: Identity, person: Person): string[] {
    const { preferred, accepted } = identity.names
    return [
        ...accepted.filter((n) => n !== preferred),
        ...identity.sets
            .filter((s) =>
                s.kind === 'name' ? !!person.label : s.opinion === 'meh',
            )
            .map(setLabel),
    ]
}

/**
 * Collapsed reference card: the five forms of every set the person uses,
 * primary first, with IPA. Not graded. `show` marks the set the current scene
 * is about without closing the card.
 */
function formsBox(
    identity: Identity,
    person: Person,
): { box: HTMLElement; show: (person: Person) => void } {
    const { secondary, ...primary } = person
    const everyone: Person[] = [primary, ...(secondary ?? [])]
    const title = el(
        'span',
        {},
        everyone.length > 1 ? 'Cheat sheet: all pronouns' : 'Cheat sheet',
    )
    const sections = everyone.map((who) => ({
        who,
        node: formsSection(who, everyone.length > 1),
    }))
    const box = el(
        'details',
        { class: 'forms' },
        el(
            'summary',
            {},
            title,
            el('span', { class: 'forms-hint' }, 'Forms to use'),
        ),
        ...sections.map((s) => s.node),
    )
    const others = alsoFine(identity, primary)
    if (others.length) {
        box.append(
            el(
                'dl',
                {},
                el('dt', {}, 'Also fine'),
                el('dd', {}, others.join(', ')),
            ),
        )
    }
    function show(current: Person): void {
        for (const { who, node } of sections) {
            const active = who.label === current.label
            node.classList.toggle('current', active)
            if (active) node.setAttribute('data-current', 'true')
            else node.removeAttribute('data-current')
        }
    }
    show(person)
    return { box, show }
}

function formsSection(who: Person, labeled: boolean): HTMLElement {
    const forms = who.forms
    const ipa = who.pronunciations ?? {}
    const rows: Array<[string, string, string | undefined]> = [
        ['Subject', forms.pronoun_subject, ipa.pronoun_subject],
        ['Object', forms.pronoun_object, ipa.pronoun_object],
        ['Possessive', forms.possessive_determiner, ipa.possessive_determiner],
        [
            'Possessive pronoun',
            forms.possessive_pronoun,
            ipa.possessive_pronoun,
        ],
        ['Reflexive', forms.reflexive, ipa.reflexive],
    ]
    const list = el('dl')
    for (const [term, form, sound] of rows) {
        list.append(
            el('dt', {}, term),
            el('dd', {}, sound ? `${form} /${sound}/` : form),
        )
    }
    const heading = who.label ?? 'Name only'
    return el(
        'section',
        { class: 'forms-set' },
        ...(labeled || !who.label ? [el('h3', {}, heading)] : []),
        list,
    )
}

function askMeNote(
    name: string | null,
    mode: NonNullable<Identity['askMe']>,
): HTMLElement {
    const ask = name
        ? `ask ${name} which pronouns to use.`
        : 'ask which pronouns to use.'
    const text = mode === 'only' ? `Please ${ask}` : `You can also ${ask}`
    return el('p', { class: 'ask-me' }, text)
}
