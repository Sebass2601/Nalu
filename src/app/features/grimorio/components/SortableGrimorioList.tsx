"use client";

import Link from "next/link";
import { Trash2Icon } from "lucide-react";
import { ActionButton } from "@/components/ActionButton";
import { SortableItem, SortableList } from "@/components/SortableList";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { GrimorioStatus } from "@/drizzle/schema";
import { deleteGrimorioEntry, updateGrimorioOrders } from "../actions/grimorio";
import { grimorioStatusLabels } from "../lib/statusLabels";

// Every entry in reading order, drafts included. Dragging one moves it in the book.
export function SortableGrimorioList({
    entries,
}: {
    entries: { id: string; name: string; status: GrimorioStatus }[];
}) {
    return (
        <SortableList items={entries} onOrderChange={updateGrimorioOrders}>
            {items =>
                items.map(entry => (
                    <SortableItem
                        key={entry.id}
                        id={entry.id}
                        className="flex min-w-0 flex-wrap items-center gap-2"
                    >
                        <span className="min-w-0 grow font-bold wrap-break-word">
                            {entry.name}
                        </span>
                        <Badge
                            variant={
                                entry.status === "public" ? "default" : "secondary"
                            }
                        >
                            {grimorioStatusLabels[entry.status]}
                        </Badge>
                        <Button asChild size="sm" variant="outline">
                            <Link href={`/admin/grimorio/${entry.id}/edit`}>
                                Editar
                            </Link>
                        </Button>
                        <ActionButton
                            action={deleteGrimorioEntry.bind(null, entry.id)}
                            requireAreYouSure
                            variant="destructiveOutline"
                            size="sm"
                        >
                            <Trash2Icon />
                            <span className="sr-only">Eliminar contenido</span>
                        </ActionButton>
                    </SortableItem>
                ))
            }
        </SortableList>
    );
}
