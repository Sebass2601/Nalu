"use client";

import {
    BookIcon,
    BookOpenTextIcon,
    FolderIcon,
    LayoutGridIcon,
    LibraryIcon,
    LockIcon,
    MegaphoneIcon,
    PackageIcon,
    PaletteIcon,
    ReceiptTextIcon,
} from "lucide-react";
import { CornerMenu } from "@/components/ui/CornerMenu";

const ADMIN_PAGES = [
    { href: "/admin/products", label: "Productos", Icon: PackageIcon },
    { href: "/admin/courses", label: "Cursos", Icon: BookIcon },
    { href: "/admin/announcements", label: "Anuncios", Icon: MegaphoneIcon },
    { href: "/admin/grimorio", label: "Grimorio", Icon: BookOpenTextIcon },
    { href: "/admin/galeria", label: "Galería", Icon: PaletteIcon },
    { href: "/admin/biblioteca", label: "Biblioteca", Icon: LibraryIcon },
    { href: "/admin/categories", label: "Categorías", Icon: FolderIcon },
    { href: "/admin/access", label: "Accesos", Icon: LockIcon },
    { href: "/admin/purchases", label: "Ventas", Icon: ReceiptTextIcon },
];

// Every admin section, one press away from any page.
export function AdminPagesMenu() {
    return (
        <CornerMenu
            label="Secciones de administración"
            Icon={LayoutGridIcon}
            pages={ADMIN_PAGES}
        />
    );
}
