// The part of a URL that names a page, like "que-es-la-numerologia" in
// /blog/que-es-la-numerologia.

const MAX_LENGTH = 80;
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

// A name made into a slug: accents dropped, lowercase, every run of anything
// else made one hyphen. Long names are cut at a word.
export function slugify(text: string) {
    const slug = text
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");

    if (slug.length <= MAX_LENGTH) return slug;

    const cut = slug.slice(0, MAX_LENGTH + 1);
    const lastHyphen = cut.lastIndexOf("-");
    return (lastHyphen > 0 ? cut.slice(0, lastHyphen) : cut.slice(0, MAX_LENGTH)).replace(/-+$/, "");
}

export function isValidSlug(slug: string) {
    return slug.length <= MAX_LENGTH && SLUG.test(slug);
}

export const SLUG_MAX_LENGTH = MAX_LENGTH;
