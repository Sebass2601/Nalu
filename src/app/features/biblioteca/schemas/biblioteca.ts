import { z } from "zod";
import { BibliotecaStatusEnum } from "@/drizzle/schema";
import { isAmazonLink } from "../lib/amazonLink";

export const bibliotecaSchema = z.object({
    title: z.string().trim().min(1, "Escribe el título."),
    author: z.string().trim().min(1, "Escribe quién es el autor."),
    description: z.string().trim().min(1, "Escribe la reseña."),
    amazonUrl: z
        .string()
        .trim()
        .transform(value => (value === "" ? null : value))
        .nullable()
        .refine(
            value => value == null || isAmazonLink(value),
            "Pega un enlace de Amazon completo, desde https://."
        ),
    status: z.enum(BibliotecaStatusEnum.enumValues),
    color: z
        .string()
        .toLowerCase()
        .regex(/^#[0-9a-f]{6}$/, "El color no es válido."),
    // One field in the form: a cover is useless here without its size.
    image: z.object(
        {
            url: z.url(),
            width: z.int().positive(),
            height: z.int().positive(),
        },
        "Sube la portada del libro."
    ),
});
