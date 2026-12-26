"use server";

import z from "zod";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/app/features/users/actions/currentUser";
import {
    deleteGrimorioEntry as deleteGrimorioEntryDB,
    insertGrimorioEntry,
    updateGrimorioEntry as updateGrimorioEntryDB,
    updateGrimorioOrders as updateGrimorioOrdersDB,
} from "../db/grimorio";
import { canManageGrimorio } from "../permissions/grimorio";
import { grimorioSchema } from "../schemas/grimorio";

// Lands on the edit screen, since pictures can only be added once the entry exists.
export async function createGrimorioEntry(
    unsafeData: z.infer<typeof grimorioSchema>
) {
    const { success, data } = grimorioSchema.safeParse(unsafeData);

    if (!success || !canManageGrimorio(await getCurrentUser())) {
        return { error: true, message: "Hubo un error creando el contenido." };
    }

    const entry = await insertGrimorioEntry(data);

    redirect(`/admin/grimorio/${entry.id}/edit`);
}

export async function updateGrimorioEntry(
    id: string,
    unsafeData: z.infer<typeof grimorioSchema>
) {
    const { success, data } = grimorioSchema.safeParse(unsafeData);

    if (!success || !canManageGrimorio(await getCurrentUser())) {
        return {
            error: true,
            message: "Hubo un error al actualizar el contenido.",
        };
    }

    await updateGrimorioEntryDB(id, data);

    return { error: false, message: "Contenido actualizado exitosamente." };
}

export async function updateGrimorioOrders(ids: string[]) {
    if (ids.length === 0 || !canManageGrimorio(await getCurrentUser())) {
        return { error: true, message: "Error al reordenar el Grimorio." };
    }

    await updateGrimorioOrdersDB(ids);

    return { error: false, message: "Grimorio reordenado exitosamente." };
}

export async function deleteGrimorioEntry(id: string) {
    if (!canManageGrimorio(await getCurrentUser())) {
        return { error: true, message: "Error al eliminar el contenido." };
    }

    await deleteGrimorioEntryDB(id);

    return { error: false, message: "Contenido eliminado exitosamente." };
}
