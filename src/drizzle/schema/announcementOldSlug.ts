import { pgTable, text, uuid } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createdAt, id } from "../schemaHelpers";
import { AnnouncementTable } from "./announcement";

// Addresses a blog article used to have. When its slug changes, the old one is
// kept here so links and search results that point at it are redirected to the
// article's current address instead of ending in a 404.
export const AnnouncementOldSlugTable = pgTable("announcement_old_slugs", {
    id,
    slug: text().notNull().unique(),
    announcementId: uuid()
        .notNull()
        .references(() => AnnouncementTable.id, { onDelete: "cascade" }),
    createdAt,
});

export const AnnouncementOldSlugRelationships = relations(
    AnnouncementOldSlugTable,
    ({ one }) => ({
        announcement: one(AnnouncementTable, {
            fields: [AnnouncementOldSlugTable.announcementId],
            references: [AnnouncementTable.id],
        }),
    })
);
