"use server";

import { z } from "zod";
import { getCurrentUser } from "@/app/features/users/actions/currentUser";
import { MAX_IMAGE_CAPTION_LENGTH } from "@/lib/imageUploads.constants";
import {
    deleteGrimorioImage as deleteGrimorioImageDB,
    insertGrimorioImages,
    updateGrimorioImageCaption as updateGrimorioImageCaptionDB,
    updateGrimorioImageOrders as updateGrimorioImageOrdersDB,
} from "../db/grimorioImages";
import { canManageGrimorio } from "../permissions/grimorio";
import { grimorioImagesSchema } from "../schemas/grimorio";

const captionSchema = z
    .string()
    .trim()
    .max(MAX_IMAGE_CAPTION_LENGTH)
    .transform(caption => (caption === "" ? null : caption));

export async function addGrimorioImages(
    grimorioId: string,
    unsafeImages: z.infer<typeof grimorioImagesSchema>
) {
    const { success, data } = grimorioImagesSchema.safeParse(unsafeImages);

    if (!success || !canManageGrimorio(await getCurrentUser())) {
        return { error: true, message: "Error al agregar las imágenes." };
    }

    await insertGrimorioImages(grimorioId, data);

    return { error: false, message: "Imágenes agregadas exitosamente." };
}

export async function updateGrimorioImageOrders(imageIds: string[]) {
    if (imageIds.length === 0 || !canManageGrimorio(await getCurrentUser())) {
        return { error: true, message: "Error al reordenar las imágenes." };
    }

    await updateGrimorioImageOrdersDB(imageIds);

    return { error: false, message: "Imágenes reordenadas exitosamente." };
}

export async function updateGrimorioImageCaption(
    id: string,
    unsafeCaption: string
) {
    const { success, data } = captionSchema.safeParse(unsafeCaption);

    if (!success || !canManageGrimorio(await getCurrentUser())) {
        return {
            error: true,
            message: "Error al actualizar el texto de la imagen.",
        };
    }

    await updateGrimorioImageCaptionDB(id, data);

    return {
        error: false,
        message: "Texto de la imagen actualizado exitosamente.",
    };
}

export async function deleteGrimorioImage(id: string) {
    if (!canManageGrimorio(await getCurrentUser())) {
        return { error: true, message: "Error al eliminar la imagen." };
    }

    await deleteGrimorioImageDB(id);

    return { error: false, message: "Imagen eliminada exitosamente." };
}
