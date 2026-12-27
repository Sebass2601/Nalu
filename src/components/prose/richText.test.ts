import { describe, expect, test } from "vitest";
import { isCourseHref, parseBlocks, parseInline, plainExcerpt, safeHref } from "./richText";

describe("parseBlocks", () => {
    test("headings, paragraphs and lists", () => {
        const content = [
            "## ¿Qué es la numerología?",
            "",
            "Un estudio de los números.",
            "Segunda línea del mismo párrafo.",
            "",
            "### Los números",
            "- Uno",
            "- Dos",
            "",
            "1. Primero",
            "2. Segundo",
        ].join("\n");

        expect(parseBlocks(content)).toEqual([
            { type: "heading", level: 2, text: "¿Qué es la numerología?" },
            { type: "paragraph", text: "Un estudio de los números.\nSegunda línea del mismo párrafo." },
            { type: "heading", level: 3, text: "Los números" },
            { type: "list", ordered: false, items: ["Uno", "Dos"] },
            { type: "list", ordered: true, start: 1, items: ["Primero", "Segundo"] },
        ]);
    });

    test("a heading or list needs no blank line around it", () => {
        expect(parseBlocks("Intro\n## Título\nTexto\n- a\n- b\nFin")).toEqual([
            { type: "paragraph", text: "Intro" },
            { type: "heading", level: 2, text: "Título" },
            { type: "paragraph", text: "Texto" },
            { type: "list", ordered: false, items: ["a", "b"] },
            { type: "paragraph", text: "Fin" },
        ]);
    });

    test("a numbered list starts at the number that was typed", () => {
        expect(parseBlocks("1. Agradece\n\n2. Reconoce\n\nUn párrafo\n\n3) Elige\n4) Cierra")).toEqual([
            { type: "list", ordered: true, start: 1, items: ["Agradece"] },
            { type: "list", ordered: true, start: 2, items: ["Reconoce"] },
            { type: "paragraph", text: "Un párrafo" },
            { type: "list", ordered: true, start: 3, items: ["Elige", "Cierra"] },
        ]);
    });

    test("text written before the editor reads as before", () => {
        expect(parseBlocks("Hola *mundo*\nsegunda línea\n\nOtro párrafo")).toEqual([
            { type: "paragraph", text: "Hola *mundo*\nsegunda línea" },
            { type: "paragraph", text: "Otro párrafo" },
        ]);
    });

    test("a lone # or an empty marker is plain text", () => {
        expect(parseBlocks("#hashtag\n##\n- ")).toEqual([
            { type: "paragraph", text: "#hashtag\n##\n-" },
        ]);
    });

    test("nothing to read", () => {
        expect(parseBlocks(null)).toEqual([]);
        expect(parseBlocks("  \n\n ")).toEqual([]);
    });
});

describe("parseInline", () => {
    test("bold with one or two asterisks", () => {
        expect(parseInline("La **numerología** y el *tarot*")).toEqual([
            { type: "text", text: "La " },
            { type: "bold", text: "numerología" },
            { type: "text", text: " y el " },
            { type: "bold", text: "tarot" },
        ]);
    });

    test("links, internal and external", () => {
        expect(parseInline("Mira [el curso](/products/abc) o [Google](https://google.com).")).toEqual([
            { type: "text", text: "Mira " },
            { type: "link", text: "el curso", href: "/products/abc" },
            { type: "text", text: " o " },
            { type: "link", text: "Google", href: "https://google.com" },
            { type: "text", text: "." },
        ]);
    });

    test("bold inside a link's text is dropped to plain", () => {
        expect(parseInline("[**Ver** curso](/products/x)")).toEqual([
            { type: "link", text: "Ver curso", href: "/products/x" },
        ]);
    });

    test("an address typed on its own is a link", () => {
        expect(parseInline("Mira https://naluescuela.com/products y vuelve")).toEqual([
            { type: "text", text: "Mira " },
            { type: "link", text: "https://naluescuela.com/products", href: "https://naluescuela.com/products" },
            { type: "text", text: " y vuelve" },
        ]);
    });

    test("the punctuation after an address is not part of it", () => {
        const address = (text: string) =>
            parseInline(text).flatMap(piece => (piece.type === "link" ? [piece.href] : []));

        // Brackets that belong to the address stay; the one that closes the sentence's does not.
        expect(address("https://doi.org/10.1016/S0065-2601(06)38002-1.")).toEqual([
            "https://doi.org/10.1016/S0065-2601(06)38002-1",
        ]);
        expect(address("(https://a.org/numerology); (https://b.org/numerology).")).toEqual([
            "https://a.org/numerology",
            "https://b.org/numerology",
        ]);
        expect(address("«https://a.org/x» ¿https://b.org/?q=1&r=2? https://c.org/a_b/…")).toEqual([
            "https://a.org/x",
            "https://b.org/?q=1&r=2",
            "https://c.org/a_b/",
        ]);
    });

    test("an address in bold is a link, without stray asterisks", () => {
        expect(parseInline("**Entra: https://a.org/x** y *https://b.org*")).toEqual([
            { type: "bold", text: "Entra: " },
            { type: "link", text: "https://a.org/x", href: "https://a.org/x" },
            { type: "text", text: " y " },
            { type: "link", text: "https://b.org", href: "https://b.org" },
        ]);
    });

    test("a written link to an address stays one link", () => {
        expect(parseInline("[https://a.org](https://a.org/x)")).toEqual([
            { type: "link", text: "https://a.org", href: "https://a.org/x" },
        ]);
    });

    test("something that only looks like an address stays as text", () => {
        expect(parseInline("https://... y https:// y javascript://a.org")).toEqual([
            { type: "text", text: "https://... y https:// y javascript://a.org" },
        ]);
    });

    test("a link to anything unsafe stays as its text", () => {
        expect(parseInline("[clic](javascript:alert(1))")).toEqual([
            { type: "text", text: "clic)" },
        ]);
        expect(parseInline("[clic](//evil.com)")).toEqual([{ type: "text", text: "clic" }]);
    });
});

describe("safeHref", () => {
    test("allows site paths, http(s) and mailto", () => {
        expect(safeHref("/products/1")).toBe("/products/1");
        expect(safeHref("https://naluescuela.com/x")).toBe("https://naluescuela.com/x");
        expect(safeHref("mailto:hola@nalu.com")).toBe("mailto:hola@nalu.com");
    });

    test("rejects everything else", () => {
        expect(safeHref("javascript:alert(1)")).toBeNull();
        expect(safeHref("//evil.com")).toBeNull();
        expect(safeHref("data:text/html,x")).toBeNull();
        expect(safeHref("products/1")).toBeNull();
    });
});

describe("isCourseHref", () => {
    test("course, category and free-class pages count, on this site", () => {
        expect(isCourseHref("/products/1")).toBe(true);
        expect(isCourseHref("/categories/2")).toBe(true);
        expect(isCourseHref("/clases-gratuitas")).toBe(true);
        expect(isCourseHref("https://naluescuela.com/products/1")).toBe(true);
        expect(isCourseHref("/blog/otro")).toBe(false);
        expect(isCourseHref("https://otro.com/products/1")).toBe(false);
    });
});

describe("plainExcerpt", () => {
    test("strips the marks and cuts at a word", () => {
        const text = "## Título\n\nLa **numerología** estudia [los números](/products/1) y sus ciclos.";
        expect(plainExcerpt(text, 200)).toBe("Título La numerología estudia los números y sus ciclos.");
        expect(plainExcerpt(text, 30)).toBe("Título La numerología estudia…");
        expect(plainExcerpt(text, 26)).toBe("Título La numerología…");
    });

    test("empty when there is nothing", () => {
        expect(plainExcerpt(null, 100)).toBe("");
    });
});
