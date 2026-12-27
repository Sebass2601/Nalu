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

// Far more than an article needs; it only keeps a mistake from filling the row.
export const FAQ_MAX = 50;

// Both halves are required: a question with no answer would open onto nothing.
const faqSchema = z.object({
    question: z.string().trim().min(1, "Escribe la pregunta.").max(300, "Máximo 300 caracteres."),
    answer: z.string().trim().min(1, "Escribe la respuesta.").max(5000, "Máximo 5000 caracteres."),
});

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
    faqs: z.array(faqSchema).max(FAQ_MAX, `Máximo ${FAQ_MAX} preguntas.`),
});

export const blogCategorySchema = z.object({
    name: z.string().trim().min(1, "Escribe un nombre.").max(60, "Máximo 60 caracteres."),
});
