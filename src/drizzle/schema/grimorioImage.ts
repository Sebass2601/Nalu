import { relations } from "drizzle-orm";
import { integer, pgTable, text, uuid } from "drizzle-orm/pg-core";
import { createdAt, id, updatedAt } from "../schemaHelpers";
import { GrimorioTable } from "./grimorio";

// The pictures inside one Grimorio entry, in carousel order.
export const GrimorioImageTable = pgTable("grimorio_images", {
    id,
    url: text().notNull(),
    caption: text(),
    // The picture's own size, read when it is uploaded. The book cuts its text
    // into pages around the picture, so it needs the shape before it loads.
    width: integer(),
    height: integer(),
    order: integer().notNull(),
    grimorioId: uuid()
        .notNull()
        .references(() => GrimorioTable.id, { onDelete: "cascade" }),
    createdAt,
    updatedAt,
});

export const GrimorioImageRelationships = relations(
    GrimorioImageTable,
    ({ one }) => ({
        grimorio: one(GrimorioTable, {
            fields: [GrimorioImageTable.grimorioId],
            references: [GrimorioTable.id],
        }),
    })
);
