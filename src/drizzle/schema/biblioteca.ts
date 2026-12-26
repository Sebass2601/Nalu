import { integer, pgEnum, pgTable, text } from "drizzle-orm/pg-core";
import { createdAt, id, updatedAt } from "../schemaHelpers";

export const bibliotecaStatuses = ["public", "private"] as const;
export type BibliotecaStatus = (typeof bibliotecaStatuses)[number];
export const BibliotecaStatusEnum = pgEnum("biblioteca_status", bibliotecaStatuses);

// One book reviewed in the Biblioteca de Nalu. No `order`, unlike the Galería and
// the Grimorio: books always stand in alphabetical order of their titles.
export const BibliotecaTable = pgTable("biblioteca", {
    id,
    title: text().notNull(),
    author: text().notNull(),
    // The review.
    description: text().notNull(),
    // Where to buy it.
    amazonUrl: text(),
    imageUrl: text().notNull(),
    // The cover's own size, read when it is uploaded: the book is built to its
    // shape before the picture has loaded.
    width: integer().notNull(),
    height: integer().notNull(),
    // What the book is bound in, as #rrggbb: the cover's dominant colour, worked
    // out when it is uploaded.
    color: text().notNull(),
    status: BibliotecaStatusEnum().notNull().default("private"),
    createdAt,
    updatedAt,
});
