import "server-only";

import { and, isNull, sql } from "drizzle-orm";
import { hash } from "bcryptjs";
import { db } from "@/drizzle/db";
import { UserTable } from "@/drizzle/schema";
import {
    RESET_PREFIX,
    RESET_RESEND_COOLDOWN_MS,
    RESET_TOKEN_TTL_MS,
} from "../lib/passwordReset";
import {
    emailFromIdentifier,
    prefixedIdentifier,
} from "../lib/oneTimeTokens";
import {
    isOneTimeTokenValid,
    issueOneTimeToken,
    spendOneTimeToken,
    withdrawOneTimeToken,
} from "./oneTimeTokens";
import { revalidateUserCache } from "./cache/users";

// Issues a fresh one-time key for this address, or null when none should be
// sent: no such account, a deleted one, or a link already sent moments ago.
//
// The caller tells the visitor the same thing in every one of those cases, so
// a null here is never shown to anybody — see the action that calls this.
//
// `email` must already be normalized (trimmed, lowercased), as `emailSchema`
// leaves it.
export async function issuePasswordReset(email: string) {
    const user = await db.query.UserTable.findFirst({
        columns: { name: true, email: true },
        where: and(
            sql`lower(${UserTable.email}) = ${email}`,
            isNull(UserTable.deletedAt)
        ),
    });
    if (user == null) return null;

    const token = await issueOneTimeToken({
        identifier: prefixedIdentifier(RESET_PREFIX, email),
        ttlMs: RESET_TOKEN_TTL_MS,
        cooldownMs: RESET_RESEND_COOLDOWN_MS,
    });
    if (token == null) return null;

    return { token, name: user.name, email: user.email };
}

export const withdrawPasswordReset = withdrawOneTimeToken;

export function isPasswordResetValid(token: string) {
    return isOneTimeTokenValid(token, RESET_PREFIX);
}

// Spends a key and sets the new password. Returns the account's email, or null
// if the key was unknown, expired or already used.
export async function redeemPasswordReset(token: string, newPassword: string) {
    // Hashed before the transaction opens: bcrypt at cost 12 takes a few
    // hundred milliseconds, and there is no reason to hold a database
    // connection while it runs. Same cost as sign-up and the profile form.
    const passwordHash = await hash(newPassword, 12);

    const user = await db.transaction(async tx => {
        const identifier = await spendOneTimeToken(tx, token, RESET_PREFIX);
        if (identifier == null) return null;

        const email = emailFromIdentifier(RESET_PREFIX, identifier);
        if (email == null) return null;

        const [user] = await tx
            .update(UserTable)
            .set({
                password: passwordHash,
                // Opening the link proves the inbox is theirs — exactly what
                // `emailVerified` records. Kept if it was already set, so the
                // original date survives.
                emailVerified: sql`coalesce(${UserTable.emailVerified}, now())`,
            })
            .where(
                and(
                    sql`lower(${UserTable.email}) = ${email}`,
                    isNull(UserTable.deletedAt)
                )
            )
            .returning({ id: UserTable.id, email: UserTable.email });

        // Undefined when the account was deleted, or its address changed,
        // after the link was sent. The key is spent either way; there is
        // nothing to reset.
        return user ?? null;
    });
    if (user == null) return null;

    // After the commit, not inside it: the cache must never be told about a
    // change that might still roll back. /profile reads whether a password is
    // set, and an account that signed up through Google has just gained one.
    revalidateUserCache(user.id);
    return user.email;
}
