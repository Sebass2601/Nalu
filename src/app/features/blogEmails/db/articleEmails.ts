import "server-only";

import { and, eq, isNull, sql } from "drizzle-orm";
import { db } from "@/drizzle/db";
import { AnnouncementTable } from "@/drizzle/schema";

// Uncached: the admin's page shows it right after a send changes it.
export async function getArticleEmailedAt(id: string) {
    const article = await db.query.AnnouncementTable.findFirst({
        columns: { emailedAt: true },
        where: eq(AnnouncementTable.id, id),
    });
    return article?.emailedAt ?? null;
}

// Marks the article as mailed, and hands it over only to whoever marked it, so
// two saves at once cannot send it twice. `updatedAt` is kept: readers see it.
export async function claimArticleEmail(id: string) {
    const [article] = await db
        .update(AnnouncementTable)
        .set({ emailedAt: new Date(), updatedAt: sql`${AnnouncementTable.updatedAt}` })
        .where(
            and(
                eq(AnnouncementTable.id, id),
                eq(AnnouncementTable.status, "public"),
                isNull(AnnouncementTable.emailedAt)
            )
        )
        .returning({
            id: AnnouncementTable.id,
            name: AnnouncementTable.name,
            slug: AnnouncementTable.slug,
            content: AnnouncementTable.content,
            metaDescription: AnnouncementTable.metaDescription,
        });
    return article ?? null;
}

export type ClaimedArticle = NonNullable<Awaited<ReturnType<typeof claimArticleEmail>>>;

// Undoes the claim when nothing was sent, so it can be tried again.
export async function releaseArticleEmail(id: string) {
    await db
        .update(AnnouncementTable)
        .set({ emailedAt: null, updatedAt: sql`${AnnouncementTable.updatedAt}` })
        .where(eq(AnnouncementTable.id, id));
}
