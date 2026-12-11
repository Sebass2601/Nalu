import { createHash, randomBytes } from "node:crypto";

// The one-time keys mailed out in links — a password reset, an email
// confirmation. This is the part they share: making a key and turning it into
// what the database stores. Each use gives its rows its own identifier prefix
// (see ./passwordReset.ts and ./emailVerification.ts), so a key issued for one
// can never be spent as the other.

// 32 random bytes — 256 bits, the same strength as the key that signs every
// session. Nobody guesses that, so no attempt counter is needed on the
// redeeming side. base64url because it survives a URL untouched: no "+", "/"
// or "=" for an email client to mangle.
export function generateOneTimeToken() {
    return randomBytes(32).toString("base64url");
}

// What the database stores instead of the key itself, for the same reason
// passwords are stored hashed: whoever reads a copy of the table should not be
// able to use what they read. A plain SHA-256 is enough here — a slow hash
// like bcrypt exists to protect weak, guessable passwords, and this key is
// neither.
export function hashOneTimeToken(token: string) {
    return createHash("sha256").update(token).digest("hex");
}

// The `identifier` column for a key, and the reverse. `verification_tokens` is
// shared with Auth.js, which writes bare email addresses there for its own
// email sign-in; a prefix keeps every row of ours distinguishable from those
// and from each other's.
export function prefixedIdentifier(prefix: string, email: string) {
    return `${prefix}${email}`;
}

export function emailFromIdentifier(prefix: string, identifier: string) {
    return identifier.startsWith(prefix) ? identifier.slice(prefix.length) : null;
}

// The link a key travels in. `siteUrl` must come from configuration, never from
// the incoming request — see AUTH_URL in src/data/env/server.ts.
export function oneTimeLink(siteUrl: string, path: string, token: string) {
    const url = new URL(path, siteUrl);
    url.searchParams.set("token", token);
    return url.toString();
}
