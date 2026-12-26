"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { DropdownMenu } from "radix-ui";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export type CornerMenuPage = { href: string; label: string; Icon: LucideIcon };

// A button for `CornerStack` that opens a list of pages, with the one you are on
// marked.
export function CornerMenu({
    label,
    Icon: TriggerIcon,
    pages,
}: {
    // What the button is called, for screen readers and on hover.
    label: string;
    Icon: LucideIcon;
    pages: CornerMenuPage[];
}) {
    return (
        <DropdownMenu.Root>
            <DropdownMenu.Trigger
                aria-label={label}
                title={label}
                className="flex size-14 cursor-pointer items-center justify-center rounded-full border border-gold/50 bg-[#0a1628]/95 text-gold shadow-lg shadow-black/40 backdrop-blur-md transition-all duration-200 hover:border-gold hover:bg-[#0a1628] hover:text-gold-bright focus-visible:ring-2 focus-visible:ring-gold/60 focus-visible:outline-none active:translate-y-px data-[state=open]:border-gold data-[state=open]:text-gold-bright sm:size-16"
            >
                <TriggerIcon aria-hidden className="size-6 sm:size-7" />
            </DropdownMenu.Trigger>

            <DropdownMenu.Portal>
                <DropdownMenu.Content
                    side="top"
                    align="end"
                    sideOffset={12}
                    collisionPadding={8}
                    className={cn(
                        "z-50 max-h-(--radix-dropdown-menu-content-available-height) w-56 overflow-y-auto rounded-2xl p-1.5",
                        "border border-gold/30 bg-[#0a1628]/95 shadow-lg shadow-black/40 backdrop-blur-md",
                        "data-[state=open]:animate-in data-[state=closed]:animate-out",
                        "data-[state=open]:fade-in-0 data-[state=closed]:fade-out-0",
                        "data-[state=open]:zoom-in-95 data-[state=closed]:zoom-out-95"
                    )}
                >
                    <PageList pages={pages} />
                </DropdownMenu.Content>
            </DropdownMenu.Portal>
        </DropdownMenu.Root>
    );
}

// Its own component because it is only drawn once the menu opens, and it is the
// only part that needs the address. On a route like /purchases/[purchaseId] the
// address is unknown while the page is prerendered, so reading it in the button
// would fail the build.
function PageList({ pages }: { pages: CornerMenuPage[] }) {
    const pathname = usePathname();

    return pages.map(({ href, label, Icon }) => {
        const isCurrent =
            pathname === href || pathname.startsWith(`${href}/`);

        return (
            <DropdownMenu.Item key={href} asChild>
                <Link
                    href={href}
                    aria-current={isCurrent ? "page" : undefined}
                    className={cn(
                        "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm [@media(max-height:420px)]:py-1.5 tracking-wide text-gold/90 outline-none transition-colors",
                        "data-highlighted:bg-gold/10 data-highlighted:text-gold-bright",
                        isCurrent && "bg-gold/15 text-gold-bright"
                    )}
                >
                    <Icon aria-hidden className="size-4" />
                    {label}
                </Link>
            </DropdownMenu.Item>
        );
    });
}
