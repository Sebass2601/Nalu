import "server-only";

import { asc, eq } from "drizzle-orm";
import { cacheTag } from "next/cache";
import { db } from "@/drizzle/db";
import { GrimorioImageTable, GrimorioTable } from "@/drizzle/schema";
import { getGrimorioGlobalTag } from "./cache/grimorio";

// The published book, in reading order. `createdAt` settles equal positions.
export async function getPublishedGrimorio() {
    "use cache";
    cacheTag(getGrimorioGlobalTag());

    return db.query.GrimorioTable.findMany({
        columns: { id: true, name: true, content: true },
        where: eq(GrimorioTable.status, "public"),
        orderBy: [asc(GrimorioTable.order), asc(GrimorioTable.createdAt)],
        with: {
            images: {
                columns: {
                    id: true,
                    url: true,
                    caption: true,
                    width: true,
                    height: true,
                },
                orderBy: asc(GrimorioImageTable.order),
            },
        },
    });
}
