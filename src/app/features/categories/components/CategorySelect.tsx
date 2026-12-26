"use client"

import Link from "next/link"
import { DropdownMenu } from "radix-ui"
import { CheckIcon, ChevronDownIcon } from "lucide-react"
import { cinzel } from "@/components/ui/fonts"
import { cn } from "@/lib/utils"

export type CategoryOption = { id: string; name: string; href: string }

// The category switcher above the catalogue: one button that opens the list of
// categories. The button always reads "Seleccionar categoría" rather than the
// category on screen, so it plainly says it can be changed; the heading below it
// already names where you are, and the list marks it with a check.
export function CategorySelect({
    options,
    current,
}: {
    options: CategoryOption[]
    current: string
}) {
    return (
        <DropdownMenu.Root>
            <DropdownMenu.Trigger
                className={cn(
                    "group mx-auto flex w-full max-w-sm items-center justify-between gap-3",
                    "rounded-full border border-gold/60 bg-gold/5 px-6 py-3.5",
                    "text-base tracking-wide text-ink-bright uppercase",
                    "cursor-pointer transition-colors outline-none select-none",
                    "hover:border-gold hover:bg-gold/10 focus-visible:border-gold",
                    "data-[state=open]:border-gold data-[state=open]:bg-gold/10"
                )}
            >
                Seleccionar categoría
                <ChevronDownIcon
                    aria-hidden
                    className="size-5 shrink-0 text-gold transition-transform duration-200 group-data-[state=open]:rotate-180"
                />
            </DropdownMenu.Trigger>

            <DropdownMenu.Portal>
                <DropdownMenu.Content
                    align="center"
                    sideOffset={8}
                    collisionPadding={12}
                    className={cn(
                        // Rendered outside the page, so it brings its own font.
                        cinzel.className,
                        // As wide as the button, and scrolls if the list ever
                        // outgrows the screen.
                        "z-50 w-(--radix-dropdown-menu-trigger-width) p-1.5",
                        "max-h-(--radix-dropdown-menu-content-available-height) overflow-y-auto",
                        "rounded-2xl border border-gold/40 bg-[#0a1628]/95 backdrop-blur-md",
                        "shadow-lg shadow-black/40",
                        "data-[state=open]:animate-in data-[state=closed]:animate-out",
                        "data-[state=open]:fade-in-0 data-[state=closed]:fade-out-0",
                        "data-[state=open]:zoom-in-95 data-[state=closed]:zoom-out-95",
                        "data-[side=bottom]:slide-in-from-top-2"
                    )}
                >
                    {options.map(option => {
                        const selected = option.id === current
                        return (
                            <DropdownMenu.Item key={option.id} asChild>
                                <Link
                                    href={option.href}
                                    aria-current={selected ? "page" : undefined}
                                    className={cn(
                                        // Rows tall enough for a thumb.
                                        "flex min-h-12 items-center justify-between gap-3 rounded-xl px-4 py-3",
                                        "text-left text-[15px] tracking-wide uppercase",
                                        "transition-colors outline-none",
                                        "data-highlighted:bg-gold/10 data-highlighted:text-ink-bright",
                                        selected ? "bg-gold/10 text-ink-bright" : "text-ink-body"
                                    )}
                                >
                                    {option.name}
                                    {selected && <CheckIcon aria-hidden className="size-4 shrink-0 text-gold" />}
                                </Link>
                            </DropdownMenu.Item>
                        )
                    })}
                </DropdownMenu.Content>
            </DropdownMenu.Portal>
        </DropdownMenu.Root>
    )
}
