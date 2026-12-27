"use client";

import { useId } from "react";
import { useFieldArray, useFormContext, useWatch } from "react-hook-form";
import type z from "zod";
import { DndContext, type DragEndEvent } from "@dnd-kit/core";
import { SortableContext, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { ArrowDownIcon, ArrowUpIcon, GripVerticalIcon, PlusIcon, Trash2Icon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { FAQ_MAX, type announcementSchema } from "../schemas/announcements";
import { FaqList } from "./FaqList";
import { RichTextEditor } from "./RichTextEditor";

type FormValues = z.infer<typeof announcementSchema>;
type Course = { id: string; name: string };

// The article's questions and answers, as part of the article form: nothing here is
// saved until the article is, with the same button.
export function FaqEditor({ courses }: { courses: Course[] }) {
    const { control } = useFormContext<FormValues>();
    const { fields, append, remove, move } = useFieldArray({ control, name: "faqs" });
    const written = useWatch({ control, name: "faqs" }).filter(
        faq => faq.question.trim() !== "" && faq.answer.trim() !== ""
    );
    const dndId = useId();

    function handleDragEnd({ active, over }: DragEndEvent) {
        if (over == null || active.id === over.id) return;
        const from = fields.findIndex(field => field.id === active.id);
        const to = fields.findIndex(field => field.id === over.id);
        if (from !== -1 && to !== -1) move(from, to);
    }

    return (
        <fieldset className="flex min-w-0 flex-col gap-4 rounded-lg border p-4">
            <legend className="px-1 text-sm font-semibold">Preguntas frecuentes</legend>
            <p className="text-sm text-muted-foreground">
                Opcional. Aparecen al final del artículo, plegadas, en este mismo orden. Se guardan junto con el
                artículo y solo se ven cuando es público.
            </p>

            <DndContext id={dndId} onDragEnd={handleDragEnd}>
                <SortableContext items={fields} strategy={verticalListSortingStrategy}>
                    {fields.map((field, index) => (
                        <FaqRow
                            key={field.id}
                            id={field.id}
                            index={index}
                            count={fields.length}
                            courses={courses}
                            onMove={to => move(index, to)}
                            onRemove={() => remove(index)}
                        />
                    ))}
                </SortableContext>
            </DndContext>

            <Button
                type="button"
                variant="outline"
                className="self-start"
                disabled={fields.length >= FAQ_MAX}
                onClick={() => append({ question: "", answer: "" }, { focusName: `faqs.${fields.length}.question` })}
            >
                <PlusIcon aria-hidden />
                Añadir pregunta
            </Button>

            {written.length > 0 && (
                <div className="flex flex-col gap-2">
                    <p className="text-sm font-medium">Vista previa</p>
                    <div className="rounded-md bg-[#0a1628] p-5">
                        <FaqList faqs={written} />
                    </div>
                </div>
            )}
        </fieldset>
    );
}

function FaqRow({
    id,
    index,
    count,
    courses,
    onMove,
    onRemove,
}: {
    id: string;
    index: number;
    count: number;
    courses: Course[];
    onMove: (to: number) => void;
    onRemove: () => void;
}) {
    const { control } = useFormContext<FormValues>();
    const { setNodeRef, setActivatorNodeRef, transform, transition, isDragging, attributes, listeners } =
        useSortable({ id });
    const number = index + 1;

    return (
        <div
            ref={setNodeRef}
            // Moved, never stretched: the rows are not all the same height.
            style={{ transform: CSS.Translate.toString(transform), transition }}
            className={cn(
                "relative flex flex-col gap-4 rounded-lg border bg-background p-3",
                isDragging && "z-10 shadow-md"
            )}
        >
            <div className="flex items-center gap-1">
                <button
                    type="button"
                    ref={setActivatorNodeRef}
                    className="cursor-grab touch-none rounded p-1 text-muted-foreground"
                    {...attributes}
                    {...listeners}
                    aria-label={`Arrastrar la pregunta ${number}`}
                >
                    <GripVerticalIcon aria-hidden className="size-5" />
                </button>
                <span className="mr-auto text-sm font-medium">Pregunta {number}</span>
                <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={`Subir la pregunta ${number}`}
                    disabled={index === 0}
                    onClick={() => onMove(index - 1)}
                >
                    <ArrowUpIcon aria-hidden />
                </Button>
                <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={`Bajar la pregunta ${number}`}
                    disabled={index === count - 1}
                    onClick={() => onMove(index + 1)}
                >
                    <ArrowDownIcon aria-hidden />
                </Button>
                <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="text-destructive"
                    aria-label={`Eliminar la pregunta ${number}`}
                    onClick={onRemove}
                >
                    <Trash2Icon aria-hidden />
                </Button>
            </div>

            <FormField
                control={control}
                name={`faqs.${index}.question`}
                render={({ field }) => (
                    <FormItem>
                        <FormLabel>Pregunta</FormLabel>
                        <FormControl>
                            <Input {...field} placeholder="¿Necesito saber numerología para empezar?" />
                        </FormControl>
                        <FormMessage />
                    </FormItem>
                )}
            />
            <FormField
                control={control}
                name={`faqs.${index}.answer`}
                render={({ field }) => (
                    <FormItem>
                        <FormLabel>Respuesta</FormLabel>
                        <RichTextEditor
                            compact
                            label={`Respuesta de la pregunta ${number}`}
                            value={field.value}
                            onChange={field.onChange}
                            textareaRef={field.ref}
                            courses={courses}
                            images={[]}
                        />
                        <FormMessage />
                    </FormItem>
                )}
            />
        </div>
    );
}
