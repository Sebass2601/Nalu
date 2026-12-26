import "server-only";

import { eq } from "drizzle-orm";
import { cacheTag } from "next/cache";
import { db } from "@/drizzle/db";
import { BibliotecaTable } from "@/drizzle/schema";
import { alphabetically } from "../lib/alphabetical";
import { getBibliotecaGlobalTag } from "./cache/biblioteca";

// The books visitors see, in alphabetical order.
export async function getPublishedLibros() {
    "use cache";
    cacheTag(getBibliotecaGlobalTag());

    return alphabetically(
        await db.query.BibliotecaTable.findMany({
            columns: {
                id: true,
                title: true,
                author: true,
                description: true,
                amazonUrl: true,
                imageUrl: true,
                width: true,
                height: true,
                color: true,
            },
            where: eq(BibliotecaTable.status, "public"),
        })
    );
}
