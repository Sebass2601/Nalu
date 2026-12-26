import { z } from "zod";
import { GrimorioStatusEnum } from "@/drizzle/schema";

export const grimorioSchema = z.object({
    name: z.string().trim().min(1, "Required"),
    status: z.enum(GrimorioStatusEnum.enumValues),
    // Optional so an entry can be saved, and given pictures, before its text.
    content: z
        .string()
        .transform(value => (value === "" ? null : value))
        .nullable(),
});

// An uploaded picture and its size; null when the browser could not read it.
export const grimorioImagesSchema = z
    .array(
        z.object({
            url: z.url(),
            width: z.int().positive().nullable(),
            height: z.int().positive().nullable(),
        })
    )
    .min(1);
