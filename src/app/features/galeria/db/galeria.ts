import { asc, eq, max } from "drizzle-orm";
import { cacheTag } from "next/cache";
import { db } from "@/drizzle/db";
import { GaleriaTable } from "@/drizzle/schema";
import { deleteUploadThingFiles } from "@/lib/uploadthingServer";
import { getGaleriaGlobalTag, revalidateGaleriaCache } from "./cache/galeria";

// The writes, plus the reads only the admin panel makes. These return drafts;
// what visitors see comes from `galeriaFeed`.

export async function getCuadros() {
    "use cache";
    cacheTag(getGaleriaGlobalTag());

    return db.query.GaleriaTable.findMany({
        columns: {
            id: true,
            title: true,
            owner: true,
            imageUrl: true,
            status: true,
        },
        orderBy: [asc(GaleriaTable.order), asc(GaleriaTable.createdAt)],
    });
}

export async function getCuadro(id: string) {
    "use cache";
    cacheTag(getGaleriaGlobalTag());

    return db.query.GaleriaTable.findFirst({ where: eq(GaleriaTable.id, id) });
}

// A new painting goes at the far end of the wall.
export async function insertCuadro(
    data: Omit<typeof GaleriaTable.$inferInsert, "order">
) {
    const [last] = await db
        .select({ order: max(GaleriaTable.order) })
        .from(GaleriaTable);

    await db
        .insert(GaleriaTable)
        .values({ ...data, order: (last?.order ?? -1) + 1 });

    revalidateGaleriaCache();
}

// A replaced picture is no longer used anywhere, so its file goes too.
export async function updateCuadro(
    id: string,
    data: Omit<typeof GaleriaTable.$inferInsert, "order">
) {
    const previousImageUrl = await db.transaction(async trx => {
        const [current] = await trx
            .select({ imageUrl: GaleriaTable.imageUrl })
            .from(GaleriaTable)
            .where(eq(GaleriaTable.id, id))
            .for("update");

        if (current == null) throw new Error("Cuadro no encontrado.");

        await trx.update(GaleriaTable).set(data).where(eq(GaleriaTable.id, id));

        return current.imageUrl;
    });

    if (previousImageUrl !== data.imageUrl) {
        await deleteUploadThingFiles(previousImageUrl);
    }

    revalidateGaleriaCache();
}

export async function updateCuadroOrders(ids: string[]) {
    await db.transaction(async trx => {
        for (const [order, id] of ids.entries()) {
            await trx
                .update(GaleriaTable)
                .set({ order })
                .where(eq(GaleriaTable.id, id));
        }
    });

    revalidateGaleriaCache();
}

export async function deleteCuadro(id: string) {
    const [deleted] = await db
        .delete(GaleriaTable)
        .where(eq(GaleriaTable.id, id))
        .returning({ imageUrl: GaleriaTable.imageUrl });

    if (deleted == null) throw new Error("Cuadro no encontrado.");

    await deleteUploadThingFiles(deleted.imageUrl);

    revalidateGaleriaCache();
}
