"use server";

import { redirect } from "next/navigation";
import type z from "zod";
import { getCurrentUser } from "@/app/features/users/actions/currentUser";
import {
    deleteCuadro as deleteCuadroDB,
    insertCuadro,
    updateCuadro as updateCuadroDB,
    updateCuadroOrders as updateCuadroOrdersDB,
} from "../db/galeria";
import { canManageGaleria } from "../permissions/galeria";
import { galeriaSchema } from "../schemas/galeria";

// The form keeps the picture and its size together; the table has a column each.
function toRow({ image, ...rest }: z.output<typeof galeriaSchema>) {
    return {
        ...rest,
        imageUrl: image.url,
        width: image.width,
        height: image.height,
    };
}

export async function createCuadro(unsafeData: z.input<typeof galeriaSchema>) {
    const { success, data } = galeriaSchema.safeParse(unsafeData);

    if (!success || !canManageGaleria(await getCurrentUser())) {
        return { error: true, message: "Hubo un error al crear el cuadro." };
    }

    await insertCuadro(toRow(data));

    redirect("/admin/galeria");
}

export async function updateCuadro(
    id: string,
    unsafeData: z.input<typeof galeriaSchema>
) {
    const { success, data } = galeriaSchema.safeParse(unsafeData);

    if (!success || !canManageGaleria(await getCurrentUser())) {
        return { error: true, message: "Hubo un error al actualizar el cuadro." };
    }

    await updateCuadroDB(id, toRow(data));

    return { error: false, message: "Cuadro actualizado exitosamente." };
}

export async function updateCuadroOrders(ids: string[]) {
    if (ids.length === 0 || !canManageGaleria(await getCurrentUser())) {
        return { error: true, message: "Error al reordenar la galería." };
    }

    await updateCuadroOrdersDB(ids);

    return { error: false, message: "Galería reordenada exitosamente." };
}

export async function deleteCuadro(id: string) {
    if (!canManageGaleria(await getCurrentUser())) {
        return { error: true, message: "Error al eliminar el cuadro." };
    }

    await deleteCuadroDB(id);

    return { error: false, message: "Cuadro eliminado exitosamente." };
}
