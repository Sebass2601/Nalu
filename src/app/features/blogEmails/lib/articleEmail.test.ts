import { describe, expect, it } from "vitest";
import { articleEmail } from "./articleEmail";

const base = {
    siteUrl: "https://naluescuela.com",
    slug: "que-es-la-numerologia",
    title: "Qué es la numerología",
    summary: "Un resumen.",
};

describe("articleEmail", () => {
    it("carries the title, the summary and the link in both bodies", () => {
        const { subject, html, text } = articleEmail(base);

        expect(subject).toBe(base.title);
        for (const part of [base.title, base.summary, "https://naluescuela.com/blog/que-es-la-numerologia"]) {
            expect(html).toContain(part);
            expect(text).toContain(part);
        }
    });

    it("leaves the placeholders exactly as Resend expects them", () => {
        const { html, text } = articleEmail(base);

        expect(html).toContain('href="https://naluescuela.com/baja-blog?t={{{contact.nalu_blog_token}}}"');
        expect(text).toContain("{{{RESEND_UNSUBSCRIBE_URL}}}");
    });

    it("escapes the title and draws no empty paragraph without a summary", () => {
        const { html } = articleEmail({ ...base, title: "Tú & <yo>", summary: "" });

        expect(html).toContain("Tú &amp; &lt;yo&gt;");
        expect(html).not.toMatch(/<p[^>]*><\/p>/);
    });
});
