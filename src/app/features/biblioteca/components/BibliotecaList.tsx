import Link from "next/link";
import { Trash2Icon } from "lucide-react";
import { ActionButton } from "@/components/ActionButton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { BibliotecaStatus } from "@/drizzle/schema";
import { deleteLibro } from "../actions/biblioteca";
import { bibliotecaStatusLabels } from "../lib/statusLabels";

// Every book in the order visitors find them, drafts included.
export function BibliotecaList({
    libros,
}: {
    libros: {
        id: string;
        title: string;
        author: string;
        imageUrl: string;
        color: string;
        status: BibliotecaStatus;
    }[];
}) {
    return (
        <ul className="flex flex-col divide-y rounded-lg border">
            {libros.map(libro => (
                <li
                    key={libro.id}
                    className="flex min-w-0 flex-wrap items-center gap-3 p-3"
                >
                    {/* The cover beside a spine of its binding's colour. */}
                    <span className="flex h-14 overflow-hidden rounded border">
                        <span className="w-2" style={{ background: libro.color }} />
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                            src={libro.imageUrl}
                            alt=""
                            loading="lazy"
                            className="w-10 object-cover"
                        />
                    </span>
                    <span className="min-w-0 grow basis-40 wrap-break-word">
                        <span className="block font-bold">{libro.title}</span>
                        <span className="block text-sm text-muted-foreground">
                            {libro.author}
                        </span>
                    </span>
                    <Badge
                        variant={libro.status === "public" ? "default" : "secondary"}
                    >
                        {bibliotecaStatusLabels[libro.status]}
                    </Badge>
                    <Button asChild size="sm" variant="outline">
                        <Link href={`/admin/biblioteca/${libro.id}/edit`}>Editar</Link>
                    </Button>
                    <ActionButton
                        action={deleteLibro.bind(null, libro.id)}
                        requireAreYouSure
                        variant="destructiveOutline"
                        size="sm"
                    >
                        <Trash2Icon />
                        <span className="sr-only">Eliminar libro</span>
                    </ActionButton>
                </li>
            ))}
        </ul>
    );
}
