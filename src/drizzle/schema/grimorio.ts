import { relations } from "drizzle-orm";
import { integer, pgEnum, pgTable, text } from "drizzle-orm/pg-core";
import { createdAt, id, updatedAt } from "../schemaHelpers";
import { GrimorioImageTable } from "./grimorioImage";

export const grimorioStatuses = ["public", "private"] as const;
export type GrimorioStatus = (typeof grimorioStatuses)[number];
export const GrimorioStatusEnum = pgEnum("grimorio_status", grimorioStatuses);

// One piece of writing in the Grimorio de Nalu. How many pages it fills is
// worked out in the browser, never stored: it depends on the reader's screen.
export const GrimorioTable = pgTable("grimorio", {
    id,
    name: text().notNull(),
    content: text(),
    // Position in the book. Unlike announcements, the reading order is chosen.
    order: integer().notNull(),
    status: GrimorioStatusEnum().notNull().default("private"),
    createdAt,
    updatedAt,
});

export const GrimorioRelationships = relations(GrimorioTable, ({ many }) => ({
    images: many(GrimorioImageTable),
}));
