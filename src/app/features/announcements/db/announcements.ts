import { and, asc, desc, eq, ne, sql } from "drizzle-orm";
import { cacheTag } from "next/cache";
import { db } from "@/drizzle/db";
import {
    AnnouncementImageTable,
    AnnouncementOldSlugTable,
    AnnouncementTable,
} from "@/drizzle/schema";
import { deleteUploadThingFiles } from "@/lib/uploadthingServer";
import {
    getAnnouncementGlobalTag,
    getAnnouncementIdTag,
    revalidateAnnouncementCache,
} from "./cache/announcements";

// The admin side of the Blog de Nalu: every article, drafts included.

export async function getAnnouncements() {
    "use cache";
    cacheTag(getAnnouncementGlobalTag());

    return db.query.AnnouncementTable.findMany({
        columns: {
            id: true,
            name: true,
            slug: true,
            status: true,
            createdAt: true,
            publishedAt: true,
        },
        with: { category: { columns: { name: true } } },
        orderBy: [
            sql`${AnnouncementTable.publishedAt} desc nulls first`,
            desc(AnnouncementTable.createdAt),
        ],
    });
}

export async function getAnnouncement(id: string) {
    "use cache";
    cacheTag(getAnnouncementIdTag(id));

    return db.query.AnnouncementTable.findFirst({
        columns: {
            id: true,
            name: true,
            content: true,
            faqs: true,
            status: true,
            slug: true,
            seoTitle: true,
            metaDescription: true,
            author: true,
            categoryId: true,
            publishedAt: true,
            updatedAt: true,
        },
        where: eq(AnnouncementTable.id, id),
        with: {
            images: {
                columns: { id: true, url: true, caption: true },
                orderBy: asc(AnnouncementImageTable.order),
            },
        },
    });
}

// Whether `slug` already names another article, now or in the past. `exceptId`
// is the article being edited, which may keep or take back its own addresses.
export async function findSlugOwner(slug: string, exceptId?: string) {
    const current = await db.query.AnnouncementTable.findFirst({
        columns: { id: true },
        where: exceptId
            ? and(eq(AnnouncementTable.slug, slug), ne(AnnouncementTable.id, exceptId))
            : eq(AnnouncementTable.slug, slug),
    });
    if (current != null) return "current" as const;

    const old = await db.query.AnnouncementOldSlugTable.findFirst({
        columns: { id: true },
        where: exceptId
            ? and(eq(AnnouncementOldSlugTable.slug, slug), ne(AnnouncementOldSlugTable.announcementId, exceptId))
            : eq(AnnouncementOldSlugTable.slug, slug),
    });
    return old != null ? ("old" as const) : null;
}

export async function insertAnnouncement(
    data: typeof AnnouncementTable.$inferInsert
) {
    const [newAnnouncement] = await db
        .insert(AnnouncementTable)
        .values({
            ...data,
            publishedAt: data.status === "public" ? new Date() : null,
        })
        .returning();

    if (newAnnouncement == null) throw new Error("No se pudo crear el artículo.");

    revalidateAnnouncementCache(newAnnouncement.id);

    return newAnnouncement;
}

// Saves the article. A changed slug leaves the old one behind as a redirect, and
// the first time the article goes public it gets its publication date.
export async function updateAnnouncement(
    id: string,
    data: Partial<typeof AnnouncementTable.$inferInsert>
) {
    const updatedAnnouncement = await db.transaction(async tx => {
        const before = await tx.query.AnnouncementTable.findFirst({
            columns: { slug: true, publishedAt: true },
            where: eq(AnnouncementTable.id, id),
        });
        if (before == null) return null;

        if (data.slug != null && data.slug !== before.slug) {
            // The new address stops being anyone's old one...
            await tx.delete(AnnouncementOldSlugTable).where(eq(AnnouncementOldSlugTable.slug, data.slug));
            // ...and the previous one now leads here.
            await tx
                .insert(AnnouncementOldSlugTable)
                .values({ slug: before.slug, announcementId: id })
                .onConflictDoNothing();
        }

        const publishedAt =
            before.publishedAt == null && data.status === "public" ? new Date() : undefined;

        const [row] = await tx
            .update(AnnouncementTable)
            .set({ ...data, ...(publishedAt ? { publishedAt } : {}) })
            .where(eq(AnnouncementTable.id, id))
            .returning();
        return { ...row, firstPublished: publishedAt != null };
    });

    if (updatedAnnouncement == null) {
        throw new Error("No se pudo actualizar el artículo.");
    }

    revalidateAnnouncementCache(updatedAnnouncement.id);

    return updatedAnnouncement;
}

// Removing an article takes its pictures with it: the rows by cascade, the
// uploaded files here.
export async function deleteAnnouncement(id: string) {
    const images = await db.query.AnnouncementImageTable.findMany({
        columns: { url: true },
        where: eq(AnnouncementImageTable.announcementId, id),
    });

    const [deletedAnnouncement] = await db
        .delete(AnnouncementTable)
        .where(eq(AnnouncementTable.id, id))
        .returning();

    if (deletedAnnouncement == null) {
        throw new Error("No se pudo eliminar el artículo.");
    }

    if (images.length > 0) {
        await deleteUploadThingFiles(images.map(image => image.url));
    }

    revalidateAnnouncementCache(deletedAnnouncement.id);

    return deletedAnnouncement;
}
