import { asc, eq } from "drizzle-orm";
import { cacheTag } from "next/cache";
import { db } from "@/drizzle/db";
import { BlogCategoryTable } from "@/drizzle/schema";
import { getBlogCategoryGlobalTag, revalidateBlogCategoryCache } from "./cache/blogCategories";

export async function getBlogCategories() {
    "use cache";
    cacheTag(getBlogCategoryGlobalTag());

    return db.query.BlogCategoryTable.findMany({
        columns: { id: true, name: true, slug: true },
        orderBy: asc(BlogCategoryTable.name),
    });
}

export async function findBlogCategoryBySlug(slug: string) {
    return db.query.BlogCategoryTable.findFirst({
        columns: { id: true },
        where: eq(BlogCategoryTable.slug, slug),
    });
}

export async function insertBlogCategory(data: { name: string; slug: string }) {
    const [row] = await db.insert(BlogCategoryTable).values(data).returning();
    revalidateBlogCategoryCache();
    return row;
}

export async function updateBlogCategory(id: string, data: { name: string; slug: string }) {
    const [row] = await db
        .update(BlogCategoryTable)
        .set(data)
        .where(eq(BlogCategoryTable.id, id))
        .returning();
    revalidateBlogCategoryCache();
    return row;
}

// Its articles stay, without a topic (the foreign key sets theirs to null).
export async function deleteBlogCategory(id: string) {
    const [row] = await db.delete(BlogCategoryTable).where(eq(BlogCategoryTable.id, id)).returning();
    revalidateBlogCategoryCache();
    return row;
}
