import { z } from "zod";
import { GaleriaStatusEnum } from "@/drizzle/schema";

export const galeriaSchema = z.object({
    title: z.string().trim().min(1, "Escribe el título."),
    owner: z.string().trim().min(1, "Escribe quién es el autor."),
    description: z
        .string()
        .trim()
        .transform(value => (value === "" ? null : value))
        .nullable(),
    status: z.enum(GaleriaStatusEnum.enumValues),
    // One field in the form: a picture is useless here without its size.
    image: z.object(
        {
            url: z.url(),
            width: z.int().positive(),
            height: z.int().positive(),
        },
        "Sube la imagen del cuadro."
    ),
});
