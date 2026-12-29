"use server";

import z from "zod";
import { redirect } from "next/navigation";
import { announcementSchema } from "../schemas/announcements";
import {
    canCreateAnnouncements,
    canDeleteAnnouncements,
    canUpdateAnnouncements,
} from "../permissions/announcements";
import {
    findSlugOwner,
    insertAnnouncement,
    updateAnnouncement as updateAnnouncementDB,
    deleteAnnouncement as deleteAnnouncementDB,
} from "../db/announcements";
import { mailOnFirstPublish } from "../../blogEmails/email/sendArticleEmail";
import { getCurrentUser } from "../../users/actions/currentUser";

const SLUG_TAKEN = {
    error: true,
    message: "Esa URL ya la usa otro artículo del blog. Elige otra.",
};

export async function createAnnouncement(
    unsafeData: z.infer<typeof announcementSchema>
) {
    const { success, data } = announcementSchema.safeParse(unsafeData);

    if (!success || !canCreateAnnouncements(await getCurrentUser())) {
        return { error: true, message: "Hubo un error creando el artículo." };
    }
    if ((await findSlugOwner(data.slug)) != null) return SLUG_TAKEN;

    const announcement = await insertAnnouncement(data);

    if (announcement.status === "public") await mailOnFirstPublish(announcement.id);

    redirect(`/admin/blog/${announcement.id}/edit`);
}

export async function updateAnnouncement(
    id: string,
    unsafeData: z.infer<typeof announcementSchema>
) {
    const { success, data } = announcementSchema.safeParse(unsafeData);

    if (!success || !canUpdateAnnouncements(await getCurrentUser())) {
        return {
            error: true,
            message: "Hubo un error al actualizar el artículo.",
        };
    }
    // Another article's former address may be taken over; its current one may not.
    if ((await findSlugOwner(data.slug, id)) === "current") return SLUG_TAKEN;

    const { firstPublished } = await updateAnnouncementDB(id, data);
    if (!firstPublished) return { error: false, message: "Artículo actualizado exitosamente." };

    return {
        error: false,
        message: (await mailOnFirstPublish(id))
            ? "Artículo publicado. El correo a los suscriptores sale ahora."
            : "Artículo publicado, pero el correo a los suscriptores no se envió.",
    };
}

export async function deleteAnnouncement(id: string) {
    if (!canDeleteAnnouncements(await getCurrentUser())) {
        return { error: true, message: "Error al eliminar el artículo." };
    }

    await deleteAnnouncementDB(id);

    return { error: false, message: "Artículo eliminado exitosamente." };
}
