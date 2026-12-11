import { describe, expect, it } from "vitest";
import {
    emailFromIdentifier,
    generateOneTimeToken,
    hashOneTimeToken,
    oneTimeLink,
    prefixedIdentifier,
} from "./oneTimeTokens";
import { RESET_PREFIX } from "./passwordReset";
import { VERIFY_PREFIX } from "./emailVerification";

describe("generateOneTimeToken", () => {
    it("is long, URL-safe, and different every time", () => {
        const a = generateOneTimeToken();
        const b = generateOneTimeToken();

        // 32 bytes in base64url, without padding.
        expect(a).toHaveLength(43);
        expect(a).toMatch(/^[A-Za-z0-9_-]+$/);
        expect(a).not.toBe(b);
    });
});

describe("hashOneTimeToken", () => {
    it("is stable, and never the key itself", () => {
        const token = generateOneTimeToken();

        expect(hashOneTimeToken(token)).toBe(hashOneTimeToken(token));
        expect(hashOneTimeToken(token)).not.toContain(token);
        expect(hashOneTimeToken(token)).toMatch(/^[0-9a-f]{64}$/);
    });
});

describe("identifiers", () => {
    it("round-trip an email", () => {
        const identifier = prefixedIdentifier(RESET_PREFIX, "maria@gmail.com");

        expect(emailFromIdentifier(RESET_PREFIX, identifier)).toBe("maria@gmail.com");
    });

    // Auth.js writes its own email sign-in rows to the same table, keyed on
    // the bare address. Those must never be read as one of ours.
    it("refuse a bare email, as Auth.js would store one", () => {
        expect(emailFromIdentifier(RESET_PREFIX, "maria@gmail.com")).toBeNull();
    });

    // A confirmation key must never be spendable as a password reset.
    it("refuse a key of the other kind", () => {
        const confirmation = prefixedIdentifier(VERIFY_PREFIX, "maria@gmail.com");

        expect(emailFromIdentifier(RESET_PREFIX, confirmation)).toBeNull();
    });

    it("keep the two prefixes distinct and free of LIKE wildcards", () => {
        expect(RESET_PREFIX).not.toBe(VERIFY_PREFIX);
        for (const prefix of [RESET_PREFIX, VERIFY_PREFIX]) {
            expect(prefix).not.toMatch(/[%_]/);
        }
    });
});

describe("oneTimeLink", () => {
    it("points at the configured site, on the given route", () => {
        const link = new URL(oneTimeLink("https://naluescuela.com", "/x/enlace", "abc_-123"));

        expect(link.origin).toBe("https://naluescuela.com");
        expect(link.pathname).toBe("/x/enlace");
        expect(link.searchParams.get("token")).toBe("abc_-123");
    });

    it("ignores any path on the configured address", () => {
        const link = new URL(oneTimeLink("http://localhost:3000/algo", "/x/enlace", "t"));

        expect(link.origin).toBe("http://localhost:3000");
        expect(link.pathname).toBe("/x/enlace");
    });
});
