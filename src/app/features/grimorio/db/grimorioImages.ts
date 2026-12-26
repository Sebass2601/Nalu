import { eq, max } from "drizzle-orm";
import { db } from "@/drizzle/db";
import { GrimorioImageTable } from "@/drizzle/schema";
import { deleteUploadThingFiles } from "@/lib/uploadthingServer";
import { revalidateGrimorioCache } from "./cache/grimorio";

// Appends a batch, keeping the order the files were selected in.
export async function insertGrimorioImages(
    grimorioId: string,
    images: { url: string; width: number | null; height: number | null }[]
) {
    const [last] = await db
        .select({ order: max(GrimorioImageTable.order) })
        .from(GrimorioImageTable)
        .where(eq(GrimorioImageTable.grimorioId, grimorioId));
    const nextOrder = (last?.order ?? -1) + 1;

    await db.insert(GrimorioImageTable).values(
        images.map((image, index) => ({
            ...image,
            grimorioId,
            order: nextOrder + index,
        }))
    );

    revalidateGrimorioCache();
}

export async function updateGrimorioImageOrders(imageIds: string[]) {
    await db.transaction(async trx => {
        for (const [order, id] of imageIds.entries()) {
            await trx
                .update(GrimorioImageTable)
                .set({ order })
                .where(eq(GrimorioImageTable.id, id));
        }
    });

    revalidateGrimorioCache();
}

export async function updateGrimorioImageCaption(
    id: string,
    caption: string | null
) {
    const [updated] = await db
        .update(GrimorioImageTable)
        .set({ caption })
        .where(eq(GrimorioImageTable.id, id))
        .returning({ id: GrimorioImageTable.id });

    if (updated == null) throw new Error("Imagen no encontrada.");

    revalidateGrimorioCache();
}

export async function deleteGrimorioImage(id: string) {
    const [deleted] = await db
        .delete(GrimorioImageTable)
        .where(eq(GrimorioImageTable.id, id))
        .returning();

    if (deleted == null) throw new Error("Imagen no encontrada.");

    await deleteUploadThingFiles(deleted.url);

    revalidateGrimorioCache();
}
