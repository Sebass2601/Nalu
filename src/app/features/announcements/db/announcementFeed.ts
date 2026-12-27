import "server-only";

import { and, asc, desc, eq, sql } from "drizzle-orm";
import { cacheTag } from "next/cache";
import { db } from "@/drizzle/db";
import {
    AnnouncementImageTable,
    AnnouncementOldSlugTable,
    AnnouncementTable,
} from "@/drizzle/schema";
import {
    getAnnouncementGlobalTag,
    getAnnouncementIdTag,
} from "./cache/announcements";

// What a visitor may read. Private articles are absent from every query here, so
// "unpublished" means the same on every page: not there at all.

const newestFirst = [
    sql`${AnnouncementTable.publishedAt} desc nulls last`,
    desc(AnnouncementTable.createdAt),
];

// Every published article, newest first: the blog's side menu and the sitemap.
export async function getPublishedAnnouncements() {
    "use cache";
    cacheTag(getAnnouncementGlobalTag());

    return db.query.AnnouncementTable.findMany({
        columns: { id: true, name: true, slug: true, createdAt: true, publishedAt: true, updatedAt: true },
        with: { category: { columns: { name: true, slug: true } } },
        where: eq(AnnouncementTable.status, "public"),
        orderBy: newestFirst,
    });
}

// One published article by its address, with everything its page draws.
export async function getPublishedAnnouncementBySlug(slug: string) {
    "use cache";
    cacheTag(getAnnouncementGlobalTag());

    const article = await db.query.AnnouncementTable.findFirst({
        columns: {
            id: true,
            name: true,
            slug: true,
            content: true,
            faqs: true,
            seoTitle: true,
            metaDescription: true,
            author: true,
            createdAt: true,
            publishedAt: true,
            updatedAt: true,
        },
        where: and(eq(AnnouncementTable.slug, slug), eq(AnnouncementTable.status, "public")),
        with: {
            category: { columns: { name: true, slug: true } },
            images: {
                columns: { id: true, url: true, caption: true },
                orderBy: asc(AnnouncementImageTable.order),
            },
        },
    });
    if (article != null) cacheTag(getAnnouncementIdTag(article.id));
    return article;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Where an address that is not a current slug should lead: an article's old slug,
// or the id the article was linked by before slugs existed. Null when neither.
export async function findPublishedArticleRedirect(slugOrId: string) {
    "use cache";
    cacheTag(getAnnouncementGlobalTag());

    const old = await db.query.AnnouncementOldSlugTable.findFirst({
        columns: { announcementId: true },
        where: eq(AnnouncementOldSlugTable.slug, slugOrId),
    });
    const id = old?.announcementId ?? (UUID.test(slugOrId) ? slugOrId : null);
    if (id == null) return null;

    const article = await db.query.AnnouncementTable.findFirst({
        columns: { slug: true },
        where: and(eq(AnnouncementTable.id, id), eq(AnnouncementTable.status, "public")),
    });
    return article?.slug ?? null;
}
