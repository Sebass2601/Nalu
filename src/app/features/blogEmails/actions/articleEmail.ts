"use server";

import { revalidatePath } from "next/cache";
import { canUpdateAnnouncements } from "../../announcements/permissions/announcements";
import { getCurrentUser } from "../../users/actions/currentUser";
import { claimArticleEmail } from "../db/articleEmails";
import { blogEmailsConfigured } from "../email/resendList";
import { sendArticleEmail } from "../email/sendArticleEmail";

// The admin's "send by email" button, for an article that was not mailed when it
// was published: an older one, or one whose email failed.
export async function sendArticleEmailNow(id: string) {
    if (!canUpdateAnnouncements(await getCurrentUser())) {
        return { error: true, message: "No tienes permiso para enviar este correo." };
    }
    if (!blogEmailsConfigured()) {
        return { error: true, message: "Falta configurar RESEND_BROADCAST_API_KEY en el servidor." };
    }

    const article = await claimArticleEmail(id);
    if (article == null) {
        return { error: true, message: "El artículo no está público o ya se envió." };
    }

    try {
        const total = await sendArticleEmail(article);
        return {
            error: false,
            message:
                total === 0
                    ? "Todavía no hay suscriptores, así que no se envió a nadie."
                    : `Correo enviado a ${total} ${total === 1 ? "suscriptor" : "suscriptores"}.`,
        };
    } catch (error) {
        console.error("[blog-email] could not send:", error);
        return { error: true, message: "No se pudo enviar el correo. Inténtalo más tarde." };
    } finally {
        revalidatePath(`/admin/blog/${id}/edit`);
    }
}
