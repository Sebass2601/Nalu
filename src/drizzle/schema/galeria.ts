import { integer, pgEnum, pgTable, text } from "drizzle-orm/pg-core";
import { createdAt, id, updatedAt } from "../schemaHelpers";

export const galeriaStatuses = ["public", "private"] as const;
export type GaleriaStatus = (typeof galeriaStatuses)[number];
export const GaleriaStatusEnum = pgEnum("galeria_status", galeriaStatuses);

// One painting in the Galería de Nalu. Each has exactly one picture, so unlike
// the Grimorio there is no table of images beside it.
export const GaleriaTable = pgTable("galeria", {
    id,
    title: text().notNull(),
    owner: text().notNull(),
    description: text(),
    imageUrl: text().notNull(),
    // The picture's own size, read when it is uploaded: the frame is built to
    // its shape before the picture has loaded.
    width: integer().notNull(),
    height: integer().notNull(),
    // Position along the wall.
    order: integer().notNull(),
    status: GaleriaStatusEnum().notNull().default("private"),
    createdAt,
    updatedAt,
});
