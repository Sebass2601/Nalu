import { eq } from "drizzle-orm";
import { cacheTag } from "next/cache";
import { db } from "@/drizzle/db";
import { BibliotecaTable } from "@/drizzle/schema";
import { deleteUploadThingFiles } from "@/lib/uploadthingServer";
import { alphabetically } from "../lib/alphabetical";
import { getBibliotecaGlobalTag, revalidateBibliotecaCache } from "./cache/biblioteca";

// The writes, plus the reads only the admin panel makes. These return drafts;
// what visitors see comes from `bibliotecaFeed`.

export async function getLibros() {
    "use cache";
    cacheTag(getBibliotecaGlobalTag());

    return alphabetically(
        await db.query.BibliotecaTable.findMany({
            columns: {
                id: true,
                title: true,
                author: true,
                imageUrl: true,
                color: true,
                status: true,
            },
        })
    );
}

export async function getLibro(id: string) {
    "use cache";
    cacheTag(getBibliotecaGlobalTag());

    return db.query.BibliotecaTable.findFirst({ where: eq(BibliotecaTable.id, id) });
}

export async function insertLibro(data: typeof BibliotecaTable.$inferInsert) {
    await db.insert(BibliotecaTable).values(data);

    revalidateBibliotecaCache();
}

// A replaced cover is no longer used anywhere, so its file goes too.
export async function updateLibro(
    id: string,
    data: typeof BibliotecaTable.$inferInsert
) {
    const previousImageUrl = await db.transaction(async trx => {
        const [current] = await trx
            .select({ imageUrl: BibliotecaTable.imageUrl })
            .from(BibliotecaTable)
            .where(eq(BibliotecaTable.id, id))
            .for("update");

        if (current == null) throw new Error("Libro no encontrado.");

        await trx.update(BibliotecaTable).set(data).where(eq(BibliotecaTable.id, id));

        return current.imageUrl;
    });

    if (previousImageUrl !== data.imageUrl) {
        await deleteUploadThingFiles(previousImageUrl);
    }

    revalidateBibliotecaCache();
}

export async function deleteLibro(id: string) {
    const [deleted] = await db
        .delete(BibliotecaTable)
        .where(eq(BibliotecaTable.id, id))
        .returning({ imageUrl: BibliotecaTable.imageUrl });

    if (deleted == null) throw new Error("Libro no encontrado.");

    await deleteUploadThingFiles(deleted.imageUrl);

    revalidateBibliotecaCache();
}
