"use client";

import {
    BookOpenTextIcon,
    GiftIcon,
    GraduationCapIcon,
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
    // Not a doorway of the salon: there is no object on its table for it yet.
    { href: "/galeria", label: "Galería de Nalu", Icon: PaletteIcon },
];

// Everything the salon at /mas leads to, and the gallery, one press away from any page. While that
// page is hidden, this is the way to all of it.
export function SalonMenu() {
    return <CornerMenu label="Más secciones de Nalu" Icon={MenuIcon} pages={PAGES} />;
}
