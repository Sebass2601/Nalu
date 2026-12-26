"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import z from "zod";
import { ImageManager } from "@/components/ImageManager";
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
import { grimorioStatuses, type GrimorioStatus } from "@/drizzle/schema";
import { actionToast } from "@/lib/actionToast";
import { createGrimorioEntry, updateGrimorioEntry } from "../actions/grimorio";
import {
    addGrimorioImages,
    deleteGrimorioImage,
    updateGrimorioImageCaption,
    updateGrimorioImageOrders,
} from "../actions/grimorioImages";
import { readImageSize } from "@/lib/readImageSize";
import { grimorioStatusLabels } from "../lib/statusLabels";
import { grimorioSchema } from "../schemas/grimorio";

// Writes a Grimorio entry, or edits one. Pictures need an entry to belong to, so
// they are offered only once it has been saved.
export function GrimorioForm({
    entry,
}: {
    entry?: {
        id: string;
        name: string;
        content: string | null;
        status: GrimorioStatus;
        images: { id: string; url: string; caption: string | null }[];
    };
}) {
    const form = useForm<z.infer<typeof grimorioSchema>>({
        resolver: zodResolver(grimorioSchema),
        defaultValues: {
            name: entry?.name ?? "",
            status: entry?.status ?? "private",
            content: entry?.content ?? "",
        },
    });

    async function onSubmit(values: z.infer<typeof grimorioSchema>) {
        // Creating redirects from the server, so only errors come back from it.
        const action =
            entry == null
                ? createGrimorioEntry
                : updateGrimorioEntry.bind(null, entry.id);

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
                        name="name"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>
                                    <RequiredLabelIcon />
                                    Nombre
                                </FormLabel>
                                <FormControl>
                                    <Input {...field} />
                                </FormControl>
                                <FormDescription>
                                    Se muestra como título en el libro.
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
                                                {grimorioStatusLabels[field.value]}
                                            </SelectValue>
                                        </SelectTrigger>
                                    </FormControl>
                                    <SelectContent>
                                        {grimorioStatuses.map(status => (
                                            <SelectItem key={status} value={status}>
                                                {grimorioStatusLabels[status]}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                <FormDescription>
                                    Solo los contenidos públicos aparecen en el
                                    libro.
                                </FormDescription>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                </div>

                <FormField
                    control={form.control}
                    name="content"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>Contenido</FormLabel>
                            <FormControl>
                                <Textarea
                                    className="min-h-60"
                                    placeholder="Separa los párrafos con una línea vacía. Escribe *entre asteriscos* lo que quieras en negrita."
                                    {...field}
                                    value={field.value ?? ""}
                                />
                            </FormControl>
                            <FormDescription>
                                El libro reparte el texto en las páginas que
                                necesite según la pantalla.
                            </FormDescription>
                            <FormMessage />
                        </FormItem>
                    )}
                />

                {entry != null ? (
                    <ImageManager
                        images={entry.images}
                        uploadEndpoint="grimorioImage"
                        actions={{
                            addImages: async urls =>
                                addGrimorioImages(
                                    entry.id,
                                    await Promise.all(urls.map(readImageSize))
                                ),
                            updateOrders: updateGrimorioImageOrders,
                            updateCaption: updateGrimorioImageCaption,
                            deleteImage: deleteGrimorioImage,
                        }}
                    />
                ) : (
                    <p className="text-sm text-muted-foreground">
                        Guarda el contenido primero para poder agregar imágenes.
                    </p>
                )}

                <div className="self-end">
                    <Button disabled={form.formState.isSubmitting} type="submit">
                        Guardar
                    </Button>
                </div>
            </form>
        </Form>
    );
}
