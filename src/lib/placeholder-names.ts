/**
 * Example names for the builder's Name placeholder, one picked at random per
 * visit. Names trans and nonbinary people often choose, roughly a third each
 * femme, masc and neutral. Hand-edit freely: keep them short (the field is
 * narrow on phones) and plain text.
 */
export const PLACEHOLDER_NAMES: readonly string[] = [
    // Neutral / enby
    'Asher',
    'Rowan',
    'River',
    'Sage',
    'Wren',
    'Remy',
    'Robin',
    'Ash',
    'Kai',
    'Quinn',
    'Rory',
    'Jesse',
    'Charlie',
    'Avery',
    'Phoenix',
    'Indigo',
    'Ari',
    'Nico',
    'Jude',
    'Cass',
    // Femme
    'Katie',
    'Luna',
    'Iris',
    'Nova',
    'Juniper',
    'Ivy',
    'Hazel',
    'Violet',
    'Aurora',
    'Stella',
    'Tess',
    'Vivian',
    'Lily',
    'Zoe',
    // Masc
    'Ezra',
    'Felix',
    'Eli',
    'Milo',
    'Theo',
    'Leo',
    'Elliot',
    'Finn',
    'Jasper',
    'Silas',
]

/** A random example name; the first one when `rng` returns 0. */
export function placeholderName(rng: () => number = Math.random): string {
    const i = Math.floor(rng() * PLACEHOLDER_NAMES.length)
    return PLACEHOLDER_NAMES.at(i) ?? PLACEHOLDER_NAMES[0]
}
