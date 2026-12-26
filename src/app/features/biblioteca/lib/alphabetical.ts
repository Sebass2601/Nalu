// The order books stand in. Done here rather than by the database, whose idea of
// alphabetical depends on how its server was installed: many put "Ética" after "Z".
const spanish = new Intl.Collator("es", { sensitivity: "base", numeric: true });

// What a title is filed under: "¿Quién soy?" goes with the Q.
const filed = (title: string) => title.replace(/^[^\p{L}\p{N}]+/u, "");

export function alphabetically<T extends { title: string }>(books: T[]) {
    return books.toSorted((a, b) => spanish.compare(filed(a.title), filed(b.title)));
}

/** The letter a title is listed under, without its accent; "#" for a number. */
export function initialOf(title: string) {
    const first = filed(title).charAt(0).toUpperCase();
    // Ñ is a letter of its own, not an N with an accent.
    const letter = first === "Ñ" ? first : first.normalize("NFD").charAt(0);
    return /\p{L}/u.test(letter) ? letter : "#";
}
