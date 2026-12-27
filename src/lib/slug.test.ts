import { describe, expect, test } from "vitest";
import { isValidSlug, slugify } from "./slug";

describe("slugify", () => {
    test("drops accents, lowercases and joins words with hyphens", () => {
        expect(slugify("¿Qué es la Numerología?")).toBe("que-es-la-numerologia");
        expect(slugify("Magia  del   Tiempo")).toBe("magia-del-tiempo");
        expect(slugify("Año nuevo, ñandú")).toBe("ano-nuevo-nandu");
    });

    test("trims hyphens at the ends and keeps digits", () => {
        expect(slugify("  -- Las 7 runas -- ")).toBe("las-7-runas");
    });

    test("cuts long names at a word, under 80 characters", () => {
        const slug = slugify("palabra ".repeat(30));
        expect(slug.length).toBeLessThanOrEqual(80);
        expect(slug.endsWith("-")).toBe(false);
        expect(slug.endsWith("palabra")).toBe(true);
    });

    test("is empty when nothing usable is left", () => {
        expect(slugify("¿¡!?")).toBe("");
    });
});

describe("isValidSlug", () => {
    test("accepts lowercase words joined by single hyphens", () => {
        expect(isValidSlug("que-es-la-numerologia")).toBe(true);
        expect(isValidSlug("tarot")).toBe(true);
        expect(isValidSlug("las-7-runas")).toBe(true);
    });

    test("rejects capitals, accents, spaces and stray hyphens", () => {
        expect(isValidSlug("Tarot")).toBe(false);
        expect(isValidSlug("numerología")).toBe(false);
        expect(isValidSlug("dos palabras")).toBe(false);
        expect(isValidSlug("-tarot")).toBe(false);
        expect(isValidSlug("tarot--runas")).toBe(false);
        expect(isValidSlug("")).toBe(false);
    });
});
