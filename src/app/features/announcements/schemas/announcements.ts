import { AnnouncementStatusEnum } from "@/drizzle/schema";
import { isValidSlug, SLUG_MAX_LENGTH } from "@/lib/slug";
import { z } from "zod";

// "" is what an untouched input submits; it is stored as null.
const optionalText = (max: number, message: string) =>
    z
        .string()
        .trim()
        .max(max, message)
        .transform(value => (value === "" ? null : value))
        .nullable();

// What the blog article form is allowed to send.
//
// `content` is optional: images belong to an article id, so an article is often
// saved before its text is written. `status` decides whether it is visible, and
// it defaults to private.
export const announcementSchema = z.object({
    name: z.string().trim().min(1, "Escribe un título."),
    status: z.enum(AnnouncementStatusEnum.enumValues),
    content: z
        .string()
        .transform(value => (value === "" ? null : value))
        .nullable(),
    slug: z
        .string()
        .trim()
        .min(1, "Escribe la URL del artículo.")
        .max(SLUG_MAX_LENGTH, `Máximo ${SLUG_MAX_LENGTH} caracteres.`)
        .refine(isValidSlug, "Solo minúsculas sin acentos, números y guiones (ej. que-es-la-numerologia)."),
    seoTitle: optionalText(100, "Máximo 100 caracteres."),
    metaDescription: optionalText(300, "Máximo 300 caracteres."),
    author: z.string().trim().min(1, "Escribe el nombre del autor.").max(100, "Máximo 100 caracteres."),
    categoryId: z
        .string()
        .nullable()
        .transform(value => (value === "" ? null : value))
        .pipe(z.uuid().nullable()),
});

export const blogCategorySchema = z.object({
    name: z.string().trim().min(1, "Escribe un nombre.").max(60, "Máximo 60 caracteres."),
});
