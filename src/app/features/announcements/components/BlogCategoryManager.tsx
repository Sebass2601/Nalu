"use client";

import { useState, useTransition } from "react";
import { CheckIcon, PencilIcon, PlusIcon, Trash2Icon, XIcon } from "lucide-react";
import { ActionButton } from "@/components/ActionButton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { actionToast } from "@/lib/actionToast";
import {
    createBlogCategory,
    deleteBlogCategory,
    renameBlogCategory,
} from "../actions/blogCategories";

type Category = { id: string; name: string; slug: string };

// The blog's topics: add one, rename one, or remove one (its articles stay,
// without a topic).
export function BlogCategoryManager({ categories }: { categories: Category[] }) {
    const [newName, setNewName] = useState("");
    const [editing, setEditing] = useState<{ id: string; name: string } | null>(null);
    const [pending, startTransition] = useTransition();

    function run(action: () => Promise<{ error: boolean; message: string }>, onDone?: () => void) {
        startTransition(async () => {
            const data = await action();
            actionToast({ actionData: data });
            if (!data.error) onDone?.();
        });
    }

    return (
        <section className="flex flex-col gap-4">
            <div>
                <h2 className="text-xl font-semibold">Categorías del blog</h2>
                <p className="text-sm text-muted-foreground">
                    Los temas con los que se ordenan los artículos (Tarot, Numerología, Runas...).
                </p>
            </div>

            <form
                className="flex max-w-md gap-2"
                onSubmit={event => {
                    event.preventDefault();
                    run(() => createBlogCategory(newName), () => setNewName(""));
                }}
            >
                <Input
                    value={newName}
                    onChange={e => setNewName(e.target.value)}
                    placeholder="Nueva categoría"
                    aria-label="Nombre de la nueva categoría"
                />
                <Button type="submit" disabled={pending || newName.trim() === ""}>
                    <PlusIcon aria-hidden />
                    Agregar
                </Button>
            </form>

            {categories.length === 0 ? (
                <p className="text-sm text-muted-foreground">Aún no hay categorías.</p>
            ) : (
                <ul className="flex max-w-md flex-col divide-y rounded-md border">
                    {categories.map(category => (
                        <li key={category.id} className="flex items-center gap-2 px-3 py-2">
                            {editing?.id === category.id ? (
                                <form
                                    className="flex flex-1 gap-2"
                                    onSubmit={event => {
                                        event.preventDefault();
                                        run(() => renameBlogCategory(category.id, editing.name), () => setEditing(null));
                                    }}
                                >
                                    <Input
                                        value={editing.name}
                                        onChange={e => setEditing({ id: category.id, name: e.target.value })}
                                        aria-label={`Nuevo nombre de ${category.name}`}
                                        autoFocus
                                    />
                                    <Button type="submit" size="sm" disabled={pending}>
                                        <CheckIcon aria-hidden />
                                        <span className="sr-only">Guardar</span>
                                    </Button>
                                    <Button type="button" size="sm" variant="ghost" onClick={() => setEditing(null)}>
                                        <XIcon aria-hidden />
                                        <span className="sr-only">Cancelar</span>
                                    </Button>
                                </form>
                            ) : (
                                <>
                                    <span className="flex-1">{category.name}</span>
                                    <Button
                                        type="button"
                                        size="sm"
                                        variant="outline"
                                        onClick={() => setEditing({ id: category.id, name: category.name })}
                                    >
                                        <PencilIcon aria-hidden />
                                        <span className="sr-only">Renombrar {category.name}</span>
                                    </Button>
                                    <ActionButton
                                        action={deleteBlogCategory.bind(null, category.id)}
                                        requireAreYouSure
                                        variant="destructiveOutline"
                                        size="sm"
                                    >
                                        <Trash2Icon aria-hidden />
                                        <span className="sr-only">Eliminar {category.name}</span>
                                    </ActionButton>
                                </>
                            )}
                        </li>
                    ))}
                </ul>
            )}
        </section>
    );
}
