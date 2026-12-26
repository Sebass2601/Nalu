"use client";

import Link from "next/link";
import { Trash2Icon } from "lucide-react";
import { ActionButton } from "@/components/ActionButton";
import { SortableItem, SortableList } from "@/components/SortableList";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { GaleriaStatus } from "@/drizzle/schema";
import { deleteCuadro, updateCuadroOrders } from "../actions/galeria";
import { galeriaStatusLabels } from "../lib/statusLabels";

// Every painting in hanging order, drafts included. Dragging one moves it along
// the wall.
export function SortableGaleriaList({
    cuadros,
}: {
    cuadros: {
        id: string;
        title: string;
        owner: string;
        imageUrl: string;
        status: GaleriaStatus;
    }[];
}) {
    return (
        <SortableList items={cuadros} onOrderChange={updateCuadroOrders}>
            {items =>
                items.map(cuadro => (
                    <SortableItem
                        key={cuadro.id}
                        id={cuadro.id}
                        className="flex min-w-0 flex-wrap items-center gap-2"
                    >
                        <img
                            src={cuadro.imageUrl}
                            alt=""
                            loading="lazy"
                            className="size-12 rounded border object-cover"
                        />
                        <span className="min-w-0 grow wrap-break-word">
                            <span className="block font-bold">{cuadro.title}</span>
                            <span className="block text-sm text-muted-foreground">
                                {cuadro.owner}
                            </span>
                        </span>
                        <Badge
                            variant={
                                cuadro.status === "public" ? "default" : "secondary"
                            }
                        >
                            {galeriaStatusLabels[cuadro.status]}
                        </Badge>
                        <Button asChild size="sm" variant="outline">
                            <Link href={`/admin/galeria/${cuadro.id}/edit`}>
                                Editar
                            </Link>
                        </Button>
                        <ActionButton
                            action={deleteCuadro.bind(null, cuadro.id)}
                            requireAreYouSure
                            variant="destructiveOutline"
                            size="sm"
                        >
                            <Trash2Icon />
                            <span className="sr-only">Eliminar cuadro</span>
                        </ActionButton>
                    </SortableItem>
                ))
            }
        </SortableList>
    );
}
