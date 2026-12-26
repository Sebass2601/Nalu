import { asc, eq, max } from "drizzle-orm";
import { cacheTag } from "next/cache";
import { db } from "@/drizzle/db";
import { GrimorioImageTable, GrimorioTable } from "@/drizzle/schema";
import { deleteUploadThingFiles } from "@/lib/uploadthingServer";
import { getGrimorioGlobalTag, revalidateGrimorioCache } from "./cache/grimorio";

// The writes, plus the reads only the admin panel makes. These return drafts;
// what visitors see comes from `grimorioFeed`.

export async function getGrimorioEntries() {
    "use cache";
    cacheTag(getGrimorioGlobalTag());

    return db.query.GrimorioTable.findMany({
        columns: { id: true, name: true, status: true },
        orderBy: [asc(GrimorioTable.order), asc(GrimorioTable.createdAt)],
    });
}

export async function getGrimorioEntry(id: string) {
    "use cache";
    cacheTag(getGrimorioGlobalTag());

    return db.query.GrimorioTable.findFirst({
        columns: { id: true, name: true, content: true, status: true },
        where: eq(GrimorioTable.id, id),
        with: {
            images: {
                columns: { id: true, url: true, caption: true },
                orderBy: asc(GrimorioImageTable.order),
            },
        },
    });
}

// A new entry goes at the end of the book.
export async function insertGrimorioEntry(
    data: Omit<typeof GrimorioTable.$inferInsert, "order">
) {
    const [last] = await db
        .select({ order: max(GrimorioTable.order) })
        .from(GrimorioTable);

    const [created] = await db
        .insert(GrimorioTable)
        .values({ ...data, order: (last?.order ?? -1) + 1 })
        .returning();

    if (created == null) throw new Error("No se pudo crear el contenido.");

    revalidateGrimorioCache();

    return created;
}

export async function updateGrimorioEntry(
    id: string,
    data: Partial<typeof GrimorioTable.$inferInsert>
) {
    const [updated] = await db
        .update(GrimorioTable)
        .set(data)
        .where(eq(GrimorioTable.id, id))
        .returning();

    if (updated == null) throw new Error("No se pudo actualizar el contenido.");

    revalidateGrimorioCache();

    return updated;
}

export async function updateGrimorioOrders(ids: string[]) {
    await db.transaction(async trx => {
        for (const [order, id] of ids.entries()) {
            await trx
                .update(GrimorioTable)
                .set({ order })
                .where(eq(GrimorioTable.id, id));
        }
    });

    revalidateGrimorioCache();
}

// The image rows cascade; the stored files do not, so their URLs are read first.
export async function deleteGrimorioEntry(id: string) {
    const images = await db.query.GrimorioImageTable.findMany({
        columns: { url: true },
        where: eq(GrimorioImageTable.grimorioId, id),
    });

    const [deleted] = await db
        .delete(GrimorioTable)
        .where(eq(GrimorioTable.id, id))
        .returning();

    if (deleted == null) throw new Error("No se pudo eliminar el contenido.");

    if (images.length > 0) {
        await deleteUploadThingFiles(images.map(image => image.url));
    }

    revalidateGrimorioCache();

    return deleted;
}
