"use server";

import { getCurrentUser } from "./currentUser";
import { sendEmailVerification } from "../email/sendEmailVerification";

export type ResendVerificationState = { sent?: boolean; message?: string };

// The "send it again" button on the reminder to confirm one's email.
//
// Only ever for the signed-in account's own address: it takes no input, so it
// cannot be pointed at anybody else's inbox.
export async function resendEmailVerification(): Promise<ResendVerificationState> {
    const { userId } = await getCurrentUser();
    if (userId == null) return { message: "Debes iniciar sesión." };

    try {
        const result = await sendEmailVerification(userId);

        if (result === "skipped") {
            // Almost always the cooldown. (Already confirmed is the other
            // case, and then the reminder is about to disappear anyway.)
            return {
                message:
                    "Ya te enviamos un enlace hace un momento. Revisa tu bandeja y la carpeta de spam.",
            };
        }

        return { sent: true, message: "Te enviamos un nuevo enlace. Revisa tu email." };
    } catch (error) {
        console.error("[email-verify] could not send:", error);
        return { message: "No pudimos enviar el email. Inténtalo más tarde." };
    }
}
