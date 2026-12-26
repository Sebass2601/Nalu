"use client";

import {
    BookOpenTextIcon,
    GiftIcon,
    GraduationCapIcon,
    LibraryIcon,
    type LucideIcon,
    MegaphoneIcon,
    MenuIcon,
    PaletteIcon,
    UsersIcon,
} from "lucide-react";
import { CornerMenu } from "./CornerMenu";
import { SALON_ENTRANCES } from "./salonEntrances";

// Keyed by the doorway's id, so a doorway added to the salon without an icon is
// a type error here rather than a blank row in the menu.
const ICONS: Record<(typeof SALON_ENTRANCES)[number]["id"], LucideIcon> = {
    anuncios: MegaphoneIcon,
    "sobre-nosotros": UsersIcon,
    cursos: GraduationCapIcon,
    grimorio: BookOpenTextIcon,
    lecciones: GiftIcon,
};

const PAGES = [
    ...SALON_ENTRANCES.map(({ id, href, label }) => ({ href, label, Icon: ICONS[id] })),
    // Not doorways of the salon: there are no objects on its table for them yet.
    { href: "/galeria", label: "Galería de Nalu", Icon: PaletteIcon },
    { href: "/biblioteca", label: "Biblioteca de Nalu", Icon: LibraryIcon },
];

// Everything the salon at /mas leads to, and the two halls, one press away from any
// page. While that page is hidden, this is the way to all of it.
export function SalonMenu() {
    return <CornerMenu label="Más secciones de Nalu" Icon={MenuIcon} pages={PAGES} />;
}
