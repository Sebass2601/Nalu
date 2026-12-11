import { describe, expect, it } from "vitest";
import { actionEmail } from "./emailTemplate";

const base = {
    name: "Ana",
    lines: ["Una línea."],
    buttonLabel: "Botón",
    link: "https://naluescuela.com/x?token=abc",
    notes: ["Una nota."],
};

describe("actionEmail", () => {
    it("puts every part in both bodies", () => {
        const { html, text } = actionEmail(base);

        for (const part of ["Ana", "Una línea.", "Una nota.", base.link]) {
            expect(text).toContain(part);
        }
        expect(html).toContain("Botón");
        expect(html).toContain(`href="${base.link}"`);
    });

    // The name is free text from sign-up. Unescaped, it could put markup — a
    // link of someone else's choosing — inside an email we really send.
    it("escapes the name", () => {
        const { html } = actionEmail({
            ...base,
            name: '<a href="https://evil.example">clic</a>',
        });

        expect(html).not.toContain('<a href="https://evil.example">');
        expect(html).toContain("&lt;a href=&quot;https://evil.example&quot;&gt;");
    });

    it("escapes the ampersands a link's query can contain", () => {
        const { html } = actionEmail({ ...base, link: "https://naluescuela.com/x?a=1&b=2" });

        expect(html).toContain("a=1&amp;b=2");
    });
});
