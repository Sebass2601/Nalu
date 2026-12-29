"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import z from "zod";
import {
    Form,
    FormControl,
    FormDescription,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
} from "@/components/ui/form";
import { RequiredLabelIcon } from "@/components/RequiredLabelIcon";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { ImageManager } from "@/components/ImageManager";
import { actionToast } from "@/lib/actionToast";
import { slugify } from "@/lib/slug";
import { plainExcerpt } from "@/components/prose/richText";
import {
    AnnouncementStatus,
    announcementStatuses,
    type Faq,
} from "@/drizzle/schema";
import {
    createAnnouncement,
    updateAnnouncement,
} from "../actions/announcements";
import {
    addAnnouncementImages,
    deleteAnnouncementImage,
    updateAnnouncementImageCaption,
    updateAnnouncementImageOrders,
} from "../actions/announcementImages";
import { announcementSchema } from "../schemas/announcements";
import { FaqEditor } from "./FaqEditor";
import { RichTextEditor } from "./RichTextEditor";

const announcementStatusLabels: Record<AnnouncementStatus, string> = {
    public: "Público",
    private: "Privado",
};

// What Google shows best: longer titles and descriptions get cut in the results.
const SEO_TITLE_TARGET = 60;
const META_DESCRIPTION_TARGET = 160;
const NO_CATEGORY = "none";

type FormValues = z.infer<typeof announcementSchema>;

function Counter({ length, target }: { length: number; target: number }) {
    return (
        <span className={length > target ? "text-amber-600" : "text-muted-foreground"}>
            {length}/{target}
        </span>
    );
}

// Write a blog article, or edit one that exists.
//
// Images belong to an article id, so a new article shows no picture list; saving
// it lands on this same form in edit mode, where the list is there.
export function AnnouncementForm({
    announcement,
    categories,
    courses,
}: {
    announcement?: {
        id: string;
        name: string;
        content: string | null;
        faqs: Faq[];
        status: AnnouncementStatus;
        slug: string;
        seoTitle: string | null;
        metaDescription: string | null;
        author: string;
        categoryId: string | null;
        publishedOn: string | null;
        updatedOn: string;
        images: { id: string; url: string; caption: string | null }[];
    };
    categories: { id: string; name: string }[];
    courses: { id: string; name: string }[];
}) {
    const form = useForm<FormValues>({
        resolver: zodResolver(announcementSchema),
        defaultValues: {
            name: announcement?.name ?? "",
            status: announcement?.status ?? "private",
            content: announcement?.content ?? "",
            faqs: announcement?.faqs ?? [],
            slug: announcement?.slug ?? "",
            seoTitle: announcement?.seoTitle ?? "",
            metaDescription: announcement?.metaDescription ?? "",
            author: announcement?.author ?? "Nalu Escuela Holística",
            categoryId: announcement?.categoryId ?? "",
        },
    });
    // A new article's URL follows its title until someone edits the URL.
    const [slugTouched, setSlugTouched] = useState(announcement != null);

    async function onSubmit(values: FormValues) {
        const action =
            announcement == null
                ? createAnnouncement
                : updateAnnouncement.bind(null, announcement.id);

        const data = await action(values);
        actionToast({ actionData: data });
    }

    const [name, slug, content, seoTitle, metaDescription] = form.watch([
        "name",
        "slug",
        "content",
        "seoTitle",
        "metaDescription",
    ]);
    // A written SEO title is used as is; otherwise the site name follows the title.
    const shownTitle = (seoTitle ?? "").trim() || `${name.trim() || "Título del artículo"} · Nalu Escuela`;
    const shownDescription =
        (metaDescription ?? "").trim() || plainExcerpt(content ?? "", META_DESCRIPTION_TARGET) || "Descripción del artículo";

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
                                    Título
                                </FormLabel>
                                <FormControl>
                                    <Input
                                        {...field}
                                        onChange={event => {
                                            field.onChange(event);
                                            if (!slugTouched) {
                                                form.setValue("slug", slugify(event.target.value), {
                                                    shouldValidate: form.formState.isSubmitted,
                                                });
                                            }
                                        }}
                                    />
                                </FormControl>
                                <FormDescription>
                                    El título del artículo (H1) y su nombre en el menú del blog.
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
                                <Select onValueChange={field.onChange} value={field.value}>
                                    <FormControl>
                                        <SelectTrigger>
                                            {/* The label is given here: the items
                                                mount only when the menu opens, so
                                                the server has none to read it from. */}
                                            <SelectValue>
                                                {announcementStatusLabels[field.value]}
                                            </SelectValue>
                                        </SelectTrigger>
                                    </FormControl>
                                    <SelectContent>
                                        {announcementStatuses.map(status => (
                                            <SelectItem key={status} value={status}>
                                                {announcementStatusLabels[status]}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                <FormDescription>
                                    Solo los artículos públicos aparecen en el blog y en el
                                    mapa del sitio para Google. La primera vez que lo haces
                                    público, se envía por correo a los suscriptores del blog.
                                </FormDescription>
                                <FormMessage />
                            </FormItem>
                        )}
                    />

                    <FormField
                        control={form.control}
                        name="slug"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>
                                    <RequiredLabelIcon />
                                    URL amigable
                                </FormLabel>
                                <div className="flex items-center gap-2">
                                    <span className="shrink-0 text-sm text-muted-foreground">/blog/</span>
                                    <FormControl>
                                        <Input
                                            {...field}
                                            onChange={event => {
                                                setSlugTouched(true);
                                                field.onChange(event);
                                            }}
                                        />
                                    </FormControl>
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        onClick={() => {
                                            setSlugTouched(true);
                                            form.setValue("slug", slugify(name), { shouldValidate: true });
                                        }}
                                    >
                                        Desde el título
                                    </Button>
                                </div>
                                <FormDescription>
                                    {announcement != null && slug !== announcement.slug
                                        ? `La dirección anterior (/blog/${announcement.slug}) seguirá funcionando y llevará a la nueva.`
                                        : "Minúsculas sin acentos y guiones, ej. que-es-la-numerologia."}
                                </FormDescription>
                                <FormMessage />
                            </FormItem>
                        )}
                    />

                    <FormField
                        control={form.control}
                        name="categoryId"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>Categoría</FormLabel>
                                <Select
                                    onValueChange={value => field.onChange(value === NO_CATEGORY ? "" : value)}
                                    value={field.value || NO_CATEGORY}
                                >
                                    <FormControl>
                                        <SelectTrigger>
                                            <SelectValue>
                                                {categories.find(c => c.id === field.value)?.name ?? "Sin categoría"}
                                            </SelectValue>
                                        </SelectTrigger>
                                    </FormControl>
                                    <SelectContent>
                                        <SelectItem value={NO_CATEGORY}>Sin categoría</SelectItem>
                                        {categories.map(category => (
                                            <SelectItem key={category.id} value={category.id}>
                                                {category.name}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                <FormDescription>
                                    Las categorías se administran en la página del blog.
                                </FormDescription>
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

                    <div className="flex flex-col justify-center gap-1 text-sm text-muted-foreground">
                        <p>
                            <span className="font-medium text-foreground">Publicado:</span>{" "}
                            {announcement?.publishedOn ?? "se fija la primera vez que el artículo se hace público."}
                        </p>
                        {announcement != null && (
                            <p>
                                <span className="font-medium text-foreground">Última actualización:</span>{" "}
                                {announcement.updatedOn}
                            </p>
                        )}
                    </div>
                </div>

                <FormField
                    control={form.control}
                    name="content"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>Contenido</FormLabel>
                            <RichTextEditor
                                value={field.value ?? ""}
                                onChange={field.onChange}
                                textareaRef={field.ref}
                                courses={courses}
                                images={announcement?.images ?? []}
                            />
                            <FormMessage />
                        </FormItem>
                    )}
                />

                <FaqEditor courses={courses} />

                <fieldset className="flex flex-col gap-4 rounded-lg border p-4">
                    <legend className="px-1 text-sm font-semibold">Cómo aparece en Google</legend>

                    <FormField
                        control={form.control}
                        name="seoTitle"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel className="flex justify-between">
                                    Título SEO
                                    <Counter length={(field.value ?? "").length} target={SEO_TITLE_TARGET} />
                                </FormLabel>
                                <FormControl>
                                    <Input {...field} value={field.value ?? ""} placeholder={name} />
                                </FormControl>
                                <FormDescription>
                                    Opcional. Se usa tal cual como título en Google; si lo dejas vacío
                                    se usa el título seguido de «· Nalu Escuela». Ideal: hasta{" "}
                                    {SEO_TITLE_TARGET} caracteres.
                                </FormDescription>
                                <FormMessage />
                            </FormItem>
                        )}
                    />

                    <FormField
                        control={form.control}
                        name="metaDescription"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel className="flex justify-between">
                                    Metadescripción
                                    <Counter
                                        length={(field.value ?? "").length}
                                        target={META_DESCRIPTION_TARGET}
                                    />
                                </FormLabel>
                                <FormControl>
                                    <Textarea {...field} value={field.value ?? ""} className="min-h-20" />
                                </FormControl>
                                <FormDescription>
                                    Opcional. El resumen bajo el título en Google. Si lo dejas vacío
                                    se usa el inicio del texto. Ideal: hasta {META_DESCRIPTION_TARGET}{" "}
                                    caracteres.
                                </FormDescription>
                                <FormMessage />
                            </FormItem>
                        )}
                    />

                    <div className="rounded-md border bg-white p-4 font-sans" aria-label="Vista previa en Google">
                        <p className="truncate text-xs text-[#4d5156]">naluescuela.com › blog › {slug || "…"}</p>
                        <p className="line-clamp-1 text-lg text-[#1a0dab]">{shownTitle}</p>
                        <p className="line-clamp-2 text-sm text-[#4d5156]">{shownDescription}</p>
                    </div>
                </fieldset>

                {announcement != null ? (
                    <ImageManager
                        images={announcement.images}
                        uploadEndpoint="announcementImage"
                        actions={{
                            addImages: urls =>
                                addAnnouncementImages(announcement.id, urls),
                            updateOrders: updateAnnouncementImageOrders,
                            updateCaption: updateAnnouncementImageCaption,
                            deleteImage: deleteAnnouncementImage,
                        }}
                    />
                ) : (
                    <p className="text-sm text-muted-foreground">
                        Guarda el artículo primero para poder agregar imágenes.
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
