import "server-only";

import { asc, eq } from "drizzle-orm";
import { cacheTag } from "next/cache";
import { db } from "@/drizzle/db";
import { GaleriaTable } from "@/drizzle/schema";
import { getGaleriaGlobalTag } from "./cache/galeria";

// The paintings on show, in the order they hang. `createdAt` settles equal positions.
export async function getPublishedCuadros() {
    "use cache";
    cacheTag(getGaleriaGlobalTag());

    return db.query.GaleriaTable.findMany({
        columns: {
            id: true,
            title: true,
            owner: true,
            description: true,
            imageUrl: true,
            width: true,
            height: true,
        },
        where: eq(GaleriaTable.status, "public"),
        orderBy: [asc(GaleriaTable.order), asc(GaleriaTable.createdAt)],
    });
}
