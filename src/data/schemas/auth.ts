import { z } from "zod";

export function normalizeEmail(email: string) {
    return email.trim().toLowerCase();
}

export const emailSchema = z
    .string()
    .transform(normalizeEmail)
    .pipe(z.email("Introduce un email válido."));

// The two checkboxes of a new account. An unticked box sends nothing at all.
export const consentSchema = z.object({
    terms: z.literal("on", "Debes aceptar los términos y condiciones."),
    blogEmails: z
        .literal("on")
        .nullish()
        .transform(value => value === "on"),
});

export const signUpSchema = z.object({
    name: z.string().min(1, "Se necesita un nombre."),
    email: emailSchema,
    password: z.string()
    .min(8, "Mínimo 8 carácteres para la contraseña.")
    .max(72, "Máximo 72 carácteres para la contraseña."),
    ...consentSchema.shape,
});

export type SignUpInput = z.infer<typeof signUpSchema>;
