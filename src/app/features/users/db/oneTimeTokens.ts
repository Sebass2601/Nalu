import "server-only";

import { and, eq, gt, like, lt } from "drizzle-orm";
import { db } from "@/drizzle/db";
import { VerificationTokenTable } from "@/drizzle/schema";
import {
    generateOneTimeToken,
    hashOneTimeToken,
} from "../lib/oneTimeTokens";

// Storage for the one-time keys mailed out in links, shared by password reset
// and email confirmation. Rows live in Auth.js's `verification_tokens` table,
// told apart by the prefix on `identifier` (see ../lib/oneTimeTokens.ts) —
// which is why every lookup here is scoped by prefix as well as by key.

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

// Issues a fresh key under `identifier`, or null when one was issued within
// the cooldown — the caller then sends nothing.
//
// Only the newest key works: issuing one deletes the others for the same
// identifier. Asking twice and then using the first email would otherwise leave
// the second key valid in an inbox for the rest of its life.
export async function issueOneTimeToken({
    identifier,
    ttlMs,
    cooldownMs,
}: {
    identifier: string;
    ttlMs: number;
    cooldownMs: number;
}) {
    const now = Date.now();

    // A key issued within the cooldown still has more than (TTL - cooldown)
    // left to live. Reading it off `expires` avoids a creation-time column the
    // shared Auth.js table does not have.
    const recent = await db.query.VerificationTokenTable.findFirst({
        columns: { identifier: true },
        where: and(
            eq(VerificationTokenTable.identifier, identifier),
            gt(VerificationTokenTable.expires, new Date(now + ttlMs - cooldownMs))
        ),
    });
    if (recent != null) return null;

    const token = generateOneTimeToken();

    await db.transaction(async tx => {
        // Housekeeping while we are here: expired keys can never be spent,
        // and nothing else ever removes them. Every kind, Auth.js's included
        // — an expired row is dead whoever wrote it.
        await tx
            .delete(VerificationTokenTable)
            .where(lt(VerificationTokenTable.expires, new Date(now)));
        await tx
            .delete(VerificationTokenTable)
            .where(eq(VerificationTokenTable.identifier, identifier));
        await tx.insert(VerificationTokenTable).values({
            identifier,
            token: hashOneTimeToken(token),
            expires: new Date(now + ttlMs),
        });
    });

    return token;
}

// Withdraws a key that was issued but whose email never left. Without this, a
// failed send would still trip the cooldown, and the person would be told to
// wait for an email that is not coming.
export async function withdrawOneTimeToken(token: string) {
    await db
        .delete(VerificationTokenTable)
        .where(eq(VerificationTokenTable.token, hashOneTimeToken(token)));
}

// Whether a key of this kind can still be spent. For drawing a page only — the
// decision that matters is made again, atomically, by `spendOneTimeToken`.
export async function isOneTimeTokenValid(token: string, prefix: string) {
    const row = await db.query.VerificationTokenTable.findFirst({
        columns: { identifier: true },
        where: liveTokenOfKind(token, prefix),
    });
    return row != null;
}

// Spends a key, returning the identifier it was issued under, or null if it was
// unknown, of another kind, expired or already spent.
//
// A single DELETE ... RETURNING: of two requests racing with the same key,
// exactly one gets the row back. A read-then-delete would let both see it
// first and both succeed. Takes the caller's transaction, so that if whatever
// the key unlocks fails to save, the key is put back rather than eaten.
export async function spendOneTimeToken(
    tx: Transaction,
    token: string,
    prefix: string
) {
    const [spent] = await tx
        .delete(VerificationTokenTable)
        .where(liveTokenOfKind(token, prefix))
        .returning({ identifier: VerificationTokenTable.identifier });
    return spent?.identifier ?? null;
}

function liveTokenOfKind(token: string, prefix: string) {
    return and(
        eq(VerificationTokenTable.token, hashOneTimeToken(token)),
        // Neither prefix contains a LIKE wildcard ("%" or "_"), so this
        // matches the prefix literally.
        like(VerificationTokenTable.identifier, `${prefix}%`),
        gt(VerificationTokenTable.expires, new Date())
    );
}
