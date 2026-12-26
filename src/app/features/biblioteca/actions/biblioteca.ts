"use server";

import { redirect } from "next/navigation";
import type z from "zod";
import { getCurrentUser } from "@/app/features/users/actions/currentUser";
import {
    deleteLibro as deleteLibroDB,
    insertLibro,
    updateLibro as updateLibroDB,
} from "../db/biblioteca";
import { canManageBiblioteca } from "../permissions/biblioteca";
import { bibliotecaSchema } from "../schemas/biblioteca";

// The form keeps the cover and its size together; the table has a column each.
function toRow({ image, ...rest }: z.output<typeof bibliotecaSchema>) {
    return {
        ...rest,
        imageUrl: image.url,
        width: image.width,
        height: image.height,
    };
}

export async function createLibro(unsafeData: z.input<typeof bibliotecaSchema>) {
    const { success, data } = bibliotecaSchema.safeParse(unsafeData);

    if (!success || !canManageBiblioteca(await getCurrentUser())) {
        return { error: true, message: "Hubo un error al crear el libro." };
    }

    await insertLibro(toRow(data));

    redirect("/admin/biblioteca");
}

export async function updateLibro(
    id: string,
    unsafeData: z.input<typeof bibliotecaSchema>
) {
    const { success, data } = bibliotecaSchema.safeParse(unsafeData);

    if (!success || !canManageBiblioteca(await getCurrentUser())) {
        return { error: true, message: "Hubo un error al actualizar el libro." };
    }

    await updateLibroDB(id, toRow(data));

    return { error: false, message: "Libro actualizado exitosamente." };
}

export async function deleteLibro(id: string) {
    if (!canManageBiblioteca(await getCurrentUser())) {
        return { error: true, message: "Error al eliminar el libro." };
    }

    await deleteLibroDB(id);

    return { error: false, message: "Libro eliminado exitosamente." };
}
