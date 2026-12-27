"use server";

import { slugify } from "@/lib/slug";
import { blogCategorySchema } from "../schemas/announcements";
import { canUpdateAnnouncements } from "../permissions/announcements";
import {
    deleteBlogCategory as deleteBlogCategoryDB,
    findBlogCategoryBySlug,
    insertBlogCategory,
    updateBlogCategory,
} from "../db/blogCategories";
import { getCurrentUser } from "../../users/actions/currentUser";

type Result = { error: boolean; message: string };

async function checked(name: string, exceptId?: string): Promise<Result | { name: string; slug: string }> {
    if (!canUpdateAnnouncements(await getCurrentUser())) {
        return { error: true, message: "No tienes permiso para cambiar las categorías." };
    }
    const parsed = blogCategorySchema.safeParse({ name });
    if (!parsed.success) return { error: true, message: parsed.error.issues[0].message };

    const slug = slugify(parsed.data.name);
    if (slug === "") return { error: true, message: "El nombre necesita al menos una letra o número." };

    const existing = await findBlogCategoryBySlug(slug);
    if (existing != null && existing.id !== exceptId) {
        return { error: true, message: "Ya existe una categoría con ese nombre." };
    }
    return { name: parsed.data.name, slug };
}

export async function createBlogCategory(name: string): Promise<Result> {
    const data = await checked(name);
    if ("error" in data) return data;

    await insertBlogCategory(data);
    return { error: false, message: "Categoría creada." };
}

export async function renameBlogCategory(id: string, name: string): Promise<Result> {
    const data = await checked(name, id);
    if ("error" in data) return data;

    await updateBlogCategory(id, data);
    return { error: false, message: "Categoría actualizada." };
}

export async function deleteBlogCategory(id: string): Promise<Result> {
    if (!canUpdateAnnouncements(await getCurrentUser())) {
        return { error: true, message: "No tienes permiso para cambiar las categorías." };
    }
    await deleteBlogCategoryDB(id);
    return { error: false, message: "Categoría eliminada. Sus artículos quedaron sin categoría." };
}
