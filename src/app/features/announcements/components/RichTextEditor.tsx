"use client";

import { useEffect, useRef, useState } from "react";
import {
    BoldIcon,
    GraduationCapIcon,
    Heading2Icon,
    Heading3Icon,
    LinkIcon,
    ListIcon,
    ListOrderedIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { ProseWithImages } from "@/components/prose/ProseWithImages";
import type { GalleryImage } from "@/components/prose/ImageGallery";
import { safeHref } from "@/components/prose/richText";
import { cn } from "@/lib/utils";

type LinePrefix = "## " | "### " | "- " | "1. ";

const ANY_PREFIX = /^(#{2,3}\s+|[-*]\s+|\d+[.)]\s+)/;

// The text with `[from, to)` replaced, and where the selection should land.
type Edit = { value: string; selectFrom: number; selectTo: number };

// Puts (or, when every line already has it, takes off) a marker at the start of
// each line the selection touches. Numbered lists count 1, 2, 3...
function toggleLinePrefix(value: string, from: number, to: number, prefix: LinePrefix): Edit {
    const start = value.lastIndexOf("\n", from - 1) + 1;
    const endBreak = value.indexOf("\n", to);
    const end = endBreak === -1 ? value.length : endBreak;
    const lines = value.slice(start, end).split("\n");

    const has = (line: string) =>
        prefix === "1. " ? /^\d+[.)]\s+/.test(line) : line.startsWith(prefix) && !line.startsWith(prefix + "#");
    const removing = lines.every(line => line.trim() === "" || has(line));

    let n = 0;
    const next = lines
        .map(line => {
            if (line.trim() === "") return line;
            const bare = line.replace(ANY_PREFIX, "");
            if (removing) return bare;
            n += 1;
            return (prefix === "1. " ? `${n}. ` : prefix) + bare;
        })
        .join("\n");

    return {
        value: value.slice(0, start) + next + value.slice(end),
        selectFrom: start,
        selectTo: start + next.length,
    };
}

function replaceSelection(value: string, from: number, to: number, text: string, select?: [number, number]): Edit {
    return {
        value: value.slice(0, from) + text + value.slice(to),
        selectFrom: from + (select?.[0] ?? text.length),
        selectTo: from + (select?.[1] ?? text.length),
    };
}

function cleanLinkText(text: string) {
    return text.replace(/[[\]\n]/g, " ").trim();
}

function ToolButton({ label, Icon, onClick }: { label: string; Icon: typeof BoldIcon; onClick: () => void }) {
    return (
        <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onClick}
            // Keeps the textarea's selection while the button is pressed.
            onMouseDown={event => event.preventDefault()}
            title={label}
        >
            <Icon aria-hidden />
            <span className="sr-only @3xl:not-sr-only">{label}</span>
        </Button>
    );
}

// The article body: a plain textarea with buttons that write the marks for
// subheadings, bold, lists and links, and a preview of how the page will read.
// `compact` is for a short piece inside a longer form: no subheadings, no preview.
export function RichTextEditor({
    value,
    onChange,
    textareaRef,
    courses,
    images,
    compact = false,
    label,
}: {
    value: string;
    onChange: (value: string) => void;
    // The form's handle on the textarea, so a failed check can focus it.
    textareaRef?: (element: HTMLTextAreaElement | null) => void;
    courses: { id: string; name: string }[];
    images: GalleryImage[];
    compact?: boolean;
    // What the textarea holds, for screen readers.
    label?: string;
}) {
    const area = useRef<HTMLTextAreaElement | null>(null);
    useEffect(() => {
        textareaRef?.(area.current);
    }, [textareaRef]);
    const [tab, setTab] = useState<"write" | "preview">("write");
    const [linkPanel, setLinkPanel] = useState<{ text: string; href: string; error?: string } | null>(null);
    const [courseKey, setCourseKey] = useState(0);

    function selection() {
        const el = area.current;
        return el ? { from: el.selectionStart, to: el.selectionEnd } : { from: value.length, to: value.length };
    }

    function apply(edit: Edit) {
        onChange(edit.value);
        requestAnimationFrame(() => {
            const el = area.current;
            if (!el) return;
            el.focus();
            el.setSelectionRange(edit.selectFrom, edit.selectTo);
        });
    }

    function prefix(p: LinePrefix) {
        const { from, to } = selection();
        apply(toggleLinePrefix(value, from, to, p));
    }

    function bold() {
        const { from, to } = selection();
        const picked = value.slice(from, to);
        if (picked === "") {
            apply(replaceSelection(value, from, to, "**negrita**", [2, 9]));
        } else {
            apply(replaceSelection(value, from, to, `**${picked.trim()}**`));
        }
    }

    function insertLink(text: string, href: string) {
        const { from, to } = selection();
        const label = cleanLinkText(text) || href;
        apply(replaceSelection(value, from, to, `[${label}](${href})`));
    }

    function openLinkPanel() {
        const { from, to } = selection();
        setLinkPanel({ text: cleanLinkText(value.slice(from, to)), href: "" });
    }

    function submitLink() {
        if (linkPanel == null) return;
        const href = linkPanel.href.trim();
        if (safeHref(href) == null) {
            setLinkPanel({
                ...linkPanel,
                error: "Usa una dirección completa (https://...) o una de esta página que empiece con / (ej. /products/...).",
            });
            return;
        }
        insertLink(linkPanel.text, href);
        setLinkPanel(null);
    }

    function linkCourse(id: string) {
        const course = courses.find(c => c.id === id);
        if (course == null) return;
        const { from, to } = selection();
        insertLink(value.slice(from, to) || course.name, `/products/${course.id}`);
        // A fresh Select, so the same course can be picked again.
        setCourseKey(k => k + 1);
    }

    return (
        // A compact one is measured by the form around it. As a container of its own,
        // inside the form's, Chrome lays it out again when an error message under it
        // goes away, and the textarea loses the cursor after the first letter.
        <div className={cn("flex flex-col gap-3", !compact && "@container")}>
            <div className="flex flex-wrap items-center gap-1.5" role="toolbar" aria-label="Formato del texto">
                {!compact && (
                    <>
                        <ToolButton label="Subtítulo" Icon={Heading2Icon} onClick={() => prefix("## ")} />
                        <ToolButton label="Subtítulo menor" Icon={Heading3Icon} onClick={() => prefix("### ")} />
                    </>
                )}
                <ToolButton label="Negrita" Icon={BoldIcon} onClick={bold} />
                <ToolButton label="Lista" Icon={ListIcon} onClick={() => prefix("- ")} />
                <ToolButton label="Lista numerada" Icon={ListOrderedIcon} onClick={() => prefix("1. ")} />
                <ToolButton label="Enlace" Icon={LinkIcon} onClick={openLinkPanel} />
                <Select key={courseKey} onValueChange={linkCourse}>
                    <SelectTrigger size="sm" className="w-auto gap-1.5" aria-label="Enlazar un curso">
                        <GraduationCapIcon aria-hidden className="size-4" />
                        <SelectValue placeholder="Enlazar curso" />
                    </SelectTrigger>
                    <SelectContent>
                        {courses.length === 0 ? (
                            <SelectItem value="none" disabled>
                                No hay cursos públicos
                            </SelectItem>
                        ) : (
                            courses.map(course => (
                                <SelectItem key={course.id} value={course.id}>
                                    {course.name}
                                </SelectItem>
                            ))
                        )}
                    </SelectContent>
                </Select>

                <div className={cn("ml-auto flex rounded-md border @4xl:hidden", compact && "hidden")}>
                    {(["write", "preview"] as const).map(t => (
                        <button
                            key={t}
                            type="button"
                            onClick={() => setTab(t)}
                            aria-pressed={tab === t}
                            className={cn(
                                "px-3 py-1 text-sm",
                                tab === t ? "bg-primary text-primary-foreground" : "text-muted-foreground"
                            )}
                        >
                            {t === "write" ? "Escribir" : "Vista previa"}
                        </button>
                    ))}
                </div>
            </div>

            {linkPanel != null && (
                <div className="flex flex-col gap-2 rounded-md border bg-muted/40 p-3 @xl:flex-row @xl:items-end">
                    <label className="flex flex-1 flex-col gap-1 text-sm">
                        Texto del enlace
                        <Input
                            value={linkPanel.text}
                            onChange={e => setLinkPanel({ ...linkPanel, text: e.target.value })}
                            placeholder="Ver el curso de Numerología"
                        />
                    </label>
                    <label className="flex flex-1 flex-col gap-1 text-sm">
                        Dirección
                        <Input
                            value={linkPanel.href}
                            onChange={e => setLinkPanel({ ...linkPanel, href: e.target.value, error: undefined })}
                            onKeyDown={e => {
                                if (e.key === "Enter") {
                                    e.preventDefault();
                                    submitLink();
                                }
                            }}
                            placeholder="https://... o /products/..."
                            autoFocus
                        />
                    </label>
                    <div className="flex gap-2">
                        <Button type="button" size="sm" onClick={submitLink}>
                            Insertar
                        </Button>
                        <Button type="button" size="sm" variant="ghost" onClick={() => setLinkPanel(null)}>
                            Cancelar
                        </Button>
                    </div>
                    {linkPanel.error && <p className="text-sm text-destructive @xl:basis-full">{linkPanel.error}</p>}
                </div>
            )}

            <div className={cn("grid grid-cols-1 gap-4", !compact && "@4xl:grid-cols-2")}>
                <Textarea
                    ref={area}
                    aria-label={label}
                    className={cn("font-mono text-sm", compact ? "min-h-28" : "min-h-96", tab === "preview" && "hidden @4xl:block")}
                    placeholder={compact ? "Escribe la respuesta." : "Escribe el artículo. Separa los párrafos con una línea vacía.\n\n## Un subtítulo\n\nTexto con **negrita** y un [enlace a un curso](/products/...)."}
                    value={value}
                    onChange={e => onChange(e.target.value)}
                />
                {!compact && (
                    <div
                        aria-label="Vista previa"
                        className={cn(
                            "max-h-[40rem] min-h-96 overflow-y-auto rounded-md bg-[#0a1628] p-5",
                            tab === "write" && "hidden @4xl:block"
                        )}
                    >
                        {value.trim() === "" ? (
                            <p className="font-sans text-sm text-ink-meta">La vista previa aparece aquí.</p>
                        ) : (
                            <ProseWithImages content={value} images={images} rich />
                        )}
                    </div>
                )}
            </div>

            {!compact && (
                <p className="text-xs text-muted-foreground">
                    Marcas: <code>## Subtítulo</code>, <code>### Subtítulo menor</code>, <code>**negrita**</code>,{" "}
                    <code>- lista</code>, <code>1. lista numerada</code>, <code>[texto](dirección)</code>. Una línea vacía
                    separa párrafos.
                </p>
            )}
        </div>
    );
}
