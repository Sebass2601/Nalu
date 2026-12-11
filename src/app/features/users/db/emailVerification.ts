import "server-only";

import { and, eq, isNull, sql } from "drizzle-orm";
import { db } from "@/drizzle/db";
import { UserTable } from "@/drizzle/schema";
import {
    VERIFY_PREFIX,
    VERIFY_RESEND_COOLDOWN_MS,
    VERIFY_TOKEN_TTL_MS,
} from "../lib/emailVerification";
import {
    emailFromIdentifier,
    prefixedIdentifier,
} from "../lib/oneTimeTokens";
import {
    issueOneTimeToken,
    spendOneTimeToken,
    withdrawOneTimeToken,
} from "./oneTimeTokens";
import { revalidateUserCache } from "./cache/users";

// Issues a confirmation key for this user's CURRENT address, or null when none
// should be sent: no such account, already confirmed, or a link sent moments
// ago.
//
// Keyed on the address rather than the user id on purpose. If the address
// changes before the link is clicked, the old link stops matching anything
// (see `redeemEmailVerification`) — a key must only ever confirm the inbox it
// was actually sent to.
export async function issueEmailVerification(userId: string) {
    const user = await db.query.UserTable.findFirst({
        columns: { name: true, email: true, emailVerified: true },
        where: and(eq(UserTable.id, userId), isNull(UserTable.deletedAt)),
    });
    if (user == null || user.emailVerified != null) return null;

    const token = await issueOneTimeToken({
        identifier: prefixedIdentifier(VERIFY_PREFIX, user.email.toLowerCase()),
        ttlMs: VERIFY_TOKEN_TTL_MS,
        cooldownMs: VERIFY_RESEND_COOLDOWN_MS,
    });
    if (token == null) return null;

    return { token, name: user.name, email: user.email };
}

export const withdrawEmailVerification = withdrawOneTimeToken;

// Spends a key and stamps the address as confirmed. True if it did, false if
// the key was unknown, expired, already used, or the account's address is no
// longer the one it was sent to.
export async function redeemEmailVerification(token: string) {
    const user = await db.transaction(async tx => {
        const identifier = await spendOneTimeToken(tx, token, VERIFY_PREFIX);
        if (identifier == null) return null;

        const email = emailFromIdentifier(VERIFY_PREFIX, identifier);
        if (email == null) return null;

        const [user] = await tx
            .update(UserTable)
            // Kept if already set: a second, older link clicked after the
            // first should not move the date the address was first proven.
            .set({ emailVerified: sql`coalesce(${UserTable.emailVerified}, now())` })
            .where(
                and(
                    sql`lower(${UserTable.email}) = ${email}`,
                    isNull(UserTable.deletedAt)
                )
            )
            .returning({ id: UserTable.id });

        return user ?? null;
    });
    if (user == null) return false;

    // After the commit — see the same step in ./passwordReset.ts.
    revalidateUserCache(user.id);
    return true;
}

// Marks an address confirmed because Google says it is.
//
// Only when the account's address is the very one Google vouched for: a Google
// sign-in proves the Google address, and the account could have been moved to a
// different one from /profile since it was linked. `IS NULL` makes this a no-op
// on every sign-in after the first.
export async function markEmailVerifiedByGoogle(userId: string, googleEmail: string) {
    const [user] = await db
        .update(UserTable)
        .set({ emailVerified: sql`now()` })
        .where(
            and(
                eq(UserTable.id, userId),
                isNull(UserTable.emailVerified),
                sql`lower(${UserTable.email}) = ${googleEmail.trim().toLowerCase()}`
            )
        )
        .returning({ id: UserTable.id });

    if (user != null) revalidateUserCache(user.id);
}
