"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import type { ReactNode } from "react"
import { cn } from "@/lib/utils"
import { bevelFace, bevelOutline } from "./plaque"

// The same plaque as a category doorway, at the size a navbar can carry.
//
// 6px of corner rather than the doorway's 12: the cut has to read as the same
// 45-degree slice on an item a third the height, and 12 would eat the corners of
// a phone-sized tile outright.
const CUT = 6
const FACE = bevelFace(CUT)
const RULE = bevelOutline({ cut: CUT, inset: 0, width: 2 })

// Where you are is the one thing a navbar knows that the page does not repeat,
// so the plaque is spent marking it rather than drawn around everything. "/" has
// to match exactly — every other route begins with it, and a prefix test would
// leave Inicio lit on every screen in the app.
function isCurrent(pathname: string, href: string) {
    if (href === "/") return pathname === "/"
    return pathname === href || pathname.startsWith(`${href}/`)
}

// One doorway in a navbar: an icon with its name under it, and the plaque that
// closes around both.
//
// At rest it is only the icon and the name. Hovering fills the glass and draws
// the gold rule; being the current section does the same and keeps it. The
// doorways' diamonds are left out: the room they take goes to the icon and name.
//
// Renders a <button> when given no `href`, which is what lets the sign-out form
// carry the same plaque as the links either side of it without a second
// component that would have to be kept in step by hand.
//
// `alsoCurrentOn` lists other sections it stands for, so "Cursos" stays lit on
// the catalogue it leads into.
export function NavItem({
    href,
    label,
    icon,
    alsoCurrentOn = [],
}: {
    href?: string
    label: string
    // Sized here, so it comes without a size of its own.
    icon: ReactNode
    alsoCurrentOn?: string[]
}) {
    const pathname = usePathname()
    const current =
        href != null && [href, ...alsoCurrentOn].some(section => isCurrent(pathname, section))

    const body = (
        <>
            {/* Frosted glass, tinted and blurred exactly like the bar it sits
                in — so it reads as a pane set into the bar rather than a shape
                floating over it. */}
            {/* The blur is switched with the tint, not left on underneath it.
                The bar is already blurring what is behind it, and a second
                blur over the same pixels leaves a visible rectangle even with
                nothing tinting it — every item would wear a faint box at rest. */}
            <span
                aria-hidden
                className={cn(
                    "pointer-events-none absolute inset-0 transition-colors duration-300",
                    current
                        ? "bg-[#0a1628]/85 backdrop-blur-md"
                        : "bg-transparent group-hover:bg-[#0a1628]/85 group-hover:backdrop-blur-md"
                )}
                style={{ clipPath: FACE }}
            />

            {/* Light sweep, the doorway's own hover gesture. Clipped to the
                face so it cannot slide out past the bevelled corners. */}
            <span
                aria-hidden
                className="pointer-events-none absolute inset-0 overflow-hidden"
                style={{ clipPath: FACE }}
            >
                <span className="absolute inset-y-0 -left-full w-1/2 -skew-x-12 bg-white/10 blur-md transition-transform duration-700 ease-out group-hover:translate-x-[400%]" />
            </span>

            {/* Gold rules on top, so the glass beneath stays see-through. */}
            <span
                aria-hidden
                className={cn(
                    "pointer-events-none absolute inset-0 bg-gold transition-opacity duration-200",
                    current ? "opacity-100" : "opacity-0 group-hover:opacity-70"
                )}
                style={{ clipPath: RULE }}
            />

            <span className="relative flex flex-col items-center gap-0.75">
                <span className="*:size-9">{icon}</span>
                {/* 11px is as small as these capitals still read on a phone. */}
                <span className="text-[11px] leading-none font-bold whitespace-nowrap uppercase min-[375px]:text-xs min-[375px]:leading-none sm:text-sm sm:leading-none sm:tracking-wide lg:text-[15px]">
                    {label}
                </span>
            </span>

        </>
    )

    const className = cn(
        // 60px of the bar's 72, sat 3px above its middle to clear the double
        // rule along the bottom.
        "group relative -top-0.75 inline-flex h-15 items-center justify-center px-1.5 select-none",
        "text-gold transition-[color,transform] duration-200 ease-out",
        // `hover:active:` so a phone tap changes nothing — a bare `active:`
        // translate made iOS Safari drop clip-path'd layers mid-press.
        // See the same line in PlaqueButton.
        "hover:-translate-y-0.5 hover:text-white hover:active:translate-y-0",
        "focus-visible:outline-none focus-visible:-translate-y-0.5",
        // Wider where a phone has the room, so little of the bar is left bare.
        "min-[360px]:px-2.5 min-[375px]:px-3 min-[412px]:px-4",
        current && "text-gold-bright"
    )

    if (href == null) {
        return (
            <button type="submit" className={cn(className, "cursor-pointer")}>
                {body}
            </button>
        )
    }

    return (
        <Link
            href={href}
            aria-current={current ? "page" : undefined}
            className={className}
        >
            {body}
        </Link>
    )
}
