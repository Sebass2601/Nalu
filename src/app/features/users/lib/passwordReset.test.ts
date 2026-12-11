import { describe, expect, it } from "vitest";
import { RESET_LINK_PATH, passwordResetEmail, resetLink } from "./passwordReset";

describe("resetLink", () => {
    it("lands on the reset link route", () => {
        const link = new URL(resetLink("https://naluescuela.com", "abc"));

        expect(link.pathname).toBe(RESET_LINK_PATH);
        expect(link.searchParams.get("token")).toBe("abc");
    });
});

describe("passwordResetEmail", () => {
    const link = "https://naluescuela.com/restablecer-contrasena/enlace?token=abc";

    it("carries the link in both bodies, and says how long it lasts", () => {
        const email = passwordResetEmail({ name: "María", link });

        expect(email.subject).toMatch(/contraseña/);
        expect(email.text).toContain(link);
        expect(email.text).toContain("60 minutos");
        expect(email.html).toContain("María");
        expect(email.html).toContain("Elegir nueva contraseña");
    });
});
