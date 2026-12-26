"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import type z from "zod";
import { ImageUploadField } from "@/components/ImageUploadField";
import { RequiredLabelIcon } from "@/components/RequiredLabelIcon";
import { Button } from "@/components/ui/button";
import {
    Form,
    FormControl,
    FormDescription,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { bibliotecaStatuses, type BibliotecaStatus } from "@/drizzle/schema";
import { actionToast } from "@/lib/actionToast";
import { createLibro, updateLibro } from "../actions/biblioteca";
import { readCover } from "../lib/readCover";
import { bibliotecaStatusLabels } from "../lib/statusLabels";
import { bibliotecaSchema } from "../schemas/biblioteca";

type Values = z.input<typeof bibliotecaSchema>;

// Adds a new book, or edits one.
export function BibliotecaForm({
    libro,
}: {
    libro?: {
        id: string;
        title: string;
        author: string;
        description: string;
        amazonUrl: string | null;
        status: BibliotecaStatus;
        imageUrl: string;
        width: number;
        height: number;
        color: string;
    };
}) {
    const form = useForm<Values>({
        resolver: zodResolver(bibliotecaSchema),
        defaultValues: {
            title: libro?.title ?? "",
            author: libro?.author ?? "",
            description: libro?.description ?? "",
            amazonUrl: libro?.amazonUrl ?? "",
            status: libro?.status ?? "private",
            color: libro?.color ?? "#6b3a1f",
            // Absent until one is uploaded, which is what the schema objects to.
            image: libro && {
                url: libro.imageUrl,
                width: libro.width,
                height: libro.height,
            },
        },
    });

    async function onImageUploaded(url: string | null) {
        if (url == null) return;
        const cover = await readCover(url);

        if (cover == null) {
            toast.error("No se pudo leer la imagen. Prueba a subirla de nuevo.");
            return;
        }

        const changed = { shouldDirty: true, shouldValidate: true };
        form.setValue("image", cover.image, changed);
        form.setValue("color", cover.color, changed);
    }

    async function onSubmit(values: Values) {
        // Creating redirects from the server, so only errors come back from it.
        const action =
            libro == null ? createLibro : updateLibro.bind(null, libro.id);

        actionToast({ actionData: await action(values) });
    }

    return (
        <Form {...form}>
            <form
                onSubmit={form.handleSubmit(onSubmit)}
                className="@container flex flex-col gap-6"
            >
                <div className="grid grid-cols-1 gap-6 @lg:grid-cols-2">
                    <FormField
                        control={form.control}
                        name="title"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>
                                    <RequiredLabelIcon />
                                    Título
                                </FormLabel>
                                <FormControl>
                                    <Input {...field} />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />

                    <FormField
                        control={form.control}
                        name="author"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>
                                    <RequiredLabelIcon />
                                    Autor
                                </FormLabel>
                                <FormControl>
                                    <Input {...field} />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />

                    <FormField
                        control={form.control}
                        name="image"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>
                                    <RequiredLabelIcon />
                                    Portada
                                </FormLabel>
                                <ImageUploadField
                                    endpoint="bibliotecaImage"
                                    value={field.value?.url}
                                    onChange={onImageUploaded}
                                    disabled={form.formState.isSubmitting}
                                />
                                <FormDescription>
                                    Solo la portada, vista de frente y sin fondo,
                                    hasta 8 MB: el resto del libro lo pone la
                                    biblioteca.
                                </FormDescription>
                                <FormMessage />
                            </FormItem>
                        )}
                    />

                    <FormField
                        control={form.control}
                        name="color"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>Color del libro</FormLabel>
                                <FormControl>
                                    <Input
                                        type="color"
                                        className="h-16 w-24 cursor-pointer p-1"
                                        {...field}
                                    />
                                </FormControl>
                                <FormDescription>
                                    Se saca solo del color que más ocupa la portada.
                                    Cámbialo si prefieres otro.
                                </FormDescription>
                                <FormMessage />
                            </FormItem>
                        )}
                    />

                    <FormField
                        control={form.control}
                        name="status"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>Estado</FormLabel>
                                <Select
                                    onValueChange={field.onChange}
                                    value={field.value}
                                >
                                    <FormControl>
                                        <SelectTrigger>
                                            {/* Passed in, or the field is blank
                                                until JavaScript arrives. */}
                                            <SelectValue>
                                                {bibliotecaStatusLabels[field.value]}
                                            </SelectValue>
                                        </SelectTrigger>
                                    </FormControl>
                                    <SelectContent>
                                        {bibliotecaStatuses.map(status => (
                                            <SelectItem key={status} value={status}>
                                                {bibliotecaStatusLabels[status]}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                <FormDescription>
                                    Solo los libros públicos aparecen en la
                                    biblioteca.
                                </FormDescription>
                                <FormMessage />
                            </FormItem>
                        )}
                    />

                    <FormField
                        control={form.control}
                        name="amazonUrl"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>Enlace de Amazon</FormLabel>
                                <FormControl>
                                    <Input
                                        inputMode="url"
                                        placeholder="https://www.amazon.com/..."
                                        {...field}
                                        value={field.value ?? ""}
                                    />
                                </FormControl>
                                <FormDescription>
                                    Aparece como una pestaña sobre la reseña. Sin
                                    enlace, no hay pestaña.
                                </FormDescription>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                </div>

                <FormField
                    control={form.control}
                    name="description"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>
                                <RequiredLabelIcon />
                                Reseña
                            </FormLabel>
                            <FormControl>
                                <Textarea
                                    className="min-h-40"
                                    placeholder="Separa los párrafos con una línea vacía. Escribe *entre asteriscos* lo que quieras en negrita."
                                    {...field}
                                />
                            </FormControl>
                            <FormMessage />
                        </FormItem>
                    )}
                />

                <div className="self-end">
                    <Button disabled={form.formState.isSubmitting} type="submit">
                        Guardar
                    </Button>
                </div>
            </form>
        </Form>
    );
}
