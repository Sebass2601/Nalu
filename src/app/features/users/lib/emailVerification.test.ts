import { describe, expect, it } from "vitest";
import {
    VERIFY_LINK_PATH,
    emailVerificationEmail,
    verifyLink,
} from "./emailVerification";

describe("verifyLink", () => {
    it("lands on the confirmation link route", () => {
        const link = new URL(verifyLink("https://naluescuela.com", "abc"));

        expect(link.pathname).toBe(VERIFY_LINK_PATH);
        expect(link.searchParams.get("token")).toBe("abc");
    });
});

describe("emailVerificationEmail", () => {
    const link = "https://naluescuela.com/verificar-email/enlace?token=abc";

    it("carries the link in both bodies", () => {
        const email = emailVerificationEmail({ name: "Ana", link });

        expect(email.subject).toMatch(/Confirma tu email/);
        expect(email.text).toContain(link);
        expect(email.html).toContain("Confirmar mi email");
    });
});
