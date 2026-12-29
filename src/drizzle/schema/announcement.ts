import { jsonb, pgEnum, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { relations, sql } from "drizzle-orm";
import { createdAt, id, updatedAt } from "../schemaHelpers";
import { AnnouncementImageTable } from "./announcementImage";
import { AnnouncementOldSlugTable } from "./announcementOldSlug";
import { BlogCategoryTable } from "./blogCategory";

// Published or still being written. The same two words a course section uses, and
// for the same reason: an announcement is either on the site or it is not, and
// there is no third state worth a column.
//
// Its own enum type rather than a shared one, because a Postgres enum belongs to
// the table it constrains — reusing `course_section_status` here would tie the
// two features' futures together for the sake of saving a type.
export const announcementStatuses = ["public", "private"] as const;
export type AnnouncementStatus = (typeof announcementStatuses)[number];
export const AnnouncementStatusEnum = pgEnum(
    "announcement_status",
    announcementStatuses
);

// One of an article's frequently asked questions. The answer takes the same marks as
// the article's text (see richText.ts).
export type Faq = { question: string; answer: string };

// One article of the Blog de Nalu, at /blog/<slug>: a heading, a piece of writing,
// and the pictures set into it. The tables keep their original "announcements"
// name; only what visitors and admins read was renamed.
//
// Shaped after a text lesson, which is what it is in every way that matters to a
// reader — and deliberately NOT stored as one. A lesson belongs to a section
// which belongs to a course, and an announcement belongs to nothing; hanging
// these off a fake course would mean a row in the catalogue that must be hidden
// from every page that lists courses.
//
// There is no `order` column. Articles are read newest first, by `publishedAt`.
export const AnnouncementTable = pgTable("announcements", {
    id,
    name: text().notNull(),
    // Nullable, like a lesson's body: the admin form saves a name and a status
    // before there is anything to read, and a draft with no words in it yet is a
    // normal stage of writing rather than an error.
    content: text(),
    // The questions at the end of the article, in the order they are read. Kept in the
    // row rather than in a table of their own: they are always read and saved together
    // with the article, and mean nothing without it.
    faqs: jsonb().$type<Faq[]>().notNull().default([]),
    // Private by default, so publishing is always something someone chose to do.
    status: AnnouncementStatusEnum().notNull().default("private"),
    // The article's address: /blog/<slug>. The app always sets it; the random
    // default only keeps an insert from failing if an older build writes a row.
    slug: text().notNull().unique().default(sql`gen_random_uuid()::text`),
    // What Google shows. Both optional: the name and the start of the text are
    // used when they are left empty.
    seoTitle: text(),
    metaDescription: text(),
    author: text().notNull().default("Nalu Escuela Holística"),
    // Set the first time the article is made public, and kept after that.
    publishedAt: timestamp({ withTimezone: true }),
    // When the article was mailed to the blog's subscribers; null if it never was.
    emailedAt: timestamp({ withTimezone: true }),
    categoryId: uuid().references(() => BlogCategoryTable.id, {
        onDelete: "set null",
    }),
    createdAt,
    updatedAt,
});

export const AnnouncementRelationships = relations(
    AnnouncementTable,
    ({ many, one }) => ({
        images: many(AnnouncementImageTable),
        oldSlugs: many(AnnouncementOldSlugTable),
        category: one(BlogCategoryTable, {
            fields: [AnnouncementTable.categoryId],
            references: [BlogCategoryTable.id],
        }),
    })
);
