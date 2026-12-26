import { expect, test } from "vitest";
import { alphabetically, initialOf } from "./alphabetical";

test("titles are filed the way a Spanish reader looks for them", () => {
    const titles = ["Zen", "ñandú", "nube", "Ética", "¿Quién soy?", "oda", "arte", "Tomo 10", "Tomo 2"];
    expect(alphabetically(titles.map(title => ({ title }))).map(book => book.title)).toEqual([
        "arte", "Ética", "nube", "ñandú", "oda", "¿Quién soy?", "Tomo 2", "Tomo 10", "Zen",
    ]);
});

test.each([
    ["Ética", "E"],
    ["ñandú", "Ñ"],
    ["¿Quién soy?", "Q"],
    ["1984", "#"],
    ["", "#"],
])("%s is listed under %s", (title, letter) => {
    expect(initialOf(title)).toBe(letter);
});
