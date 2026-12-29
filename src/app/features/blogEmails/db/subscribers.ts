import "server-only";

import { and, eq, inArray, isNotNull, isNull, sql } from "drizzle-orm";
import { db } from "@/drizzle/db";
import { UserTable } from "@/drizzle/schema";

// Who gets the blog's emails: active accounts that asked for them and confirmed
// their address. Unconfirmed ones wait, since anybody can type anybody's email at
// sign-up, and mail to strangers is what gets a sender marked as spam.
export async function getBlogSubscribers() {
    return db
        .select({ email: UserTable.email, token: UserTable.blogEmailsToken })
        .from(UserTable)
        .where(
            and(
                eq(UserTable.blogEmails, true),
                isNull(UserTable.deletedAt),
                isNotNull(UserTable.emailVerified)
            )
        );
}

// Both return the account's email, or null when there is no such account.
export async function setBlogEmailsById(userId: string, enabled: boolean) {
    const [user] = await db
        .update(UserTable)
        .set({ blogEmails: enabled })
        .where(and(eq(UserTable.id, userId), isNull(UserTable.deletedAt)))
        .returning({ email: UserTable.email });
    return user?.email ?? null;
}

export async function setBlogEmailsByToken(token: string, enabled: boolean) {
    const [user] = await db
        .update(UserTable)
        .set({ blogEmails: enabled })
        .where(and(eq(UserTable.blogEmailsToken, token), isNull(UserTable.deletedAt)))
        .returning({ email: UserTable.email });
    return user?.email ?? null;
}

export async function getBlogEmailsByToken(token: string) {
    const user = await db.query.UserTable.findFirst({
        columns: { blogEmails: true },
        where: and(eq(UserTable.blogEmailsToken, token), isNull(UserTable.deletedAt)),
    });
    return user?.blogEmails ?? null;
}

// `emails` in lower case.
export async function turnOffBlogEmails(emails: string[]) {
    if (emails.length === 0) return;
    await db
        .update(UserTable)
        .set({ blogEmails: false })
        .where(inArray(sql`lower(${UserTable.email})`, emails));
}

export async function acceptTerms(userId: string, blogEmails: boolean) {
    await db
        .update(UserTable)
        .set({ termsAcceptedAt: new Date(), blogEmails })
        .where(and(eq(UserTable.id, userId), isNull(UserTable.termsAcceptedAt)));
}
