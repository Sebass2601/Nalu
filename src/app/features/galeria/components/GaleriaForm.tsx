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
import { galeriaStatuses, type GaleriaStatus } from "@/drizzle/schema";
import { actionToast } from "@/lib/actionToast";
import { readImageSize } from "@/lib/readImageSize";
import { createCuadro, updateCuadro } from "../actions/galeria";
import { galeriaStatusLabels } from "../lib/statusLabels";
import { galeriaSchema } from "../schemas/galeria";

type Values = z.input<typeof galeriaSchema>;

// Hangs a new painting, or edits one.
export function GaleriaForm({
    cuadro,
}: {
    cuadro?: {
        id: string;
        title: string;
        owner: string;
        description: string | null;
        status: GaleriaStatus;
        imageUrl: string;
        width: number;
        height: number;
    };
}) {
    const form = useForm<Values>({
        resolver: zodResolver(galeriaSchema),
        defaultValues: {
            title: cuadro?.title ?? "",
            owner: cuadro?.owner ?? "",
            description: cuadro?.description ?? "",
            status: cuadro?.status ?? "private",
            // Absent until one is uploaded, which is what the schema objects to.
            image: cuadro && {
                url: cuadro.imageUrl,
                width: cuadro.width,
                height: cuadro.height,
            },
        },
    });

    async function onImageUploaded(url: string | null) {
        if (url == null) return;
        const { width, height } = await readImageSize(url);

        if (width == null || height == null) {
            toast.error("No se pudo leer la imagen. Prueba a subirla de nuevo.");
            return;
        }

        form.setValue(
            "image",
            { url, width, height },
            { shouldDirty: true, shouldValidate: true }
        );
    }

    async function onSubmit(values: Values) {
        // Creating redirects from the server, so only errors come back from it.
        const action =
            cuadro == null ? createCuadro : updateCuadro.bind(null, cuadro.id);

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
                        name="owner"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>
                                    <RequiredLabelIcon />
                                    Dueño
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
                                    Imagen
                                </FormLabel>
                                <ImageUploadField
                                    endpoint="galeriaImage"
                                    value={field.value?.url}
                                    onChange={onImageUploaded}
                                    disabled={form.formState.isSubmitting}
                                />
                                <FormDescription>
                                    Solo la pintura, hasta 8 MB: el marco lo pone
                                    la galería.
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
                                                {galeriaStatusLabels[field.value]}
                                            </SelectValue>
                                        </SelectTrigger>
                                    </FormControl>
                                    <SelectContent>
                                        {galeriaStatuses.map(status => (
                                            <SelectItem key={status} value={status}>
                                                {galeriaStatusLabels[status]}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                <FormDescription>
                                    Solo los cuadros públicos se cuelgan en la
                                    galería.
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
                            <FormLabel>Descripción</FormLabel>
                            <FormControl>
                                <Textarea
                                    className="min-h-40"
                                    placeholder="Separa los párrafos con una línea vacía. Escribe *entre asteriscos* lo que quieras en negrita."
                                    {...field}
                                    value={field.value ?? ""}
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
