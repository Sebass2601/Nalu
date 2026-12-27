import { pgTable, text } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createdAt, id, updatedAt } from "../schemaHelpers";
import { AnnouncementTable } from "./announcement";

// The topics of the Blog de Nalu (Tarot, Numerología, Runas...). Its own list,
// apart from the course categories, so a topic can be finer than the castle room
// its courses sit in. `slug` is the topic's name as it appears in a URL.
export const BlogCategoryTable = pgTable("blog_categories", {
    id,
    name: text().notNull(),
    slug: text().notNull().unique(),
    createdAt,
    updatedAt,
});

export const BlogCategoryRelationships = relations(
    BlogCategoryTable,
    ({ many }) => ({
        articles: many(AnnouncementTable),
    })
);
