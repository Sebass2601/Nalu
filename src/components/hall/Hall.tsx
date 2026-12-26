"use client";

import type { CSSProperties, ReactNode } from "react";
import { ChevronLeftIcon, ChevronRightIcon, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import type { HallWalk } from "./useHallWalk";

// A room walked along sideways, one stop at a time: the Galería and the Biblioteca.
//
// It is a horizontal scroll with snap points, so trackpads and arrow keys work the
// way they do everywhere else; `walker` follows the fingers. `cq` units inside are
// shares of the hall, which starts below the navbar.
export function Hall({
    walk,
    last,
    label,
    style,
    arrowClassName,
    children,
}: {
    walk: HallWalk;
    // The number of the last stop, where the way on ends.
    last: number;
    label: string;
    style: CSSProperties;
    // The height the arrows stand at.
    arrowClassName: string;
    children: ReactNode;
}) {
    const { scrollerRef, at, goTo, onScroll } = walk;

    return (
        <div
            className="absolute inset-x-0 top-18 bottom-0 overflow-hidden"
            style={{ containerType: "size", ...style }}
        >
            <div
                ref={scrollerRef}
                onScroll={onScroll}
                tabIndex={0}
                role="region"
                aria-label={label}
                className="size-full touch-pan-y touch-pinch-zoom snap-x snap-mandatory overflow-x-auto overflow-y-hidden overscroll-x-contain outline-none [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
                <div className="relative flex h-full w-max">{children}</div>
            </div>

            {/* The floor falls into shade at the screen's foot, where the small
                print is written in white. */}
            <span
                aria-hidden
                className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-linear-to-t from-[#1c0c03]/85 to-transparent"
            />
            <Arrow
                to="previous"
                hidden={at === 0}
                onPress={() => goTo(at - 1)}
                className={arrowClassName}
            />
            <Arrow
                to="next"
                hidden={at >= last}
                onPress={() => goTo(at + 1)}
                className={arrowClassName}
            />
        </div>
    );
}

// A place to stand: whatever is there comes to rest in the middle of the screen.
export function Stop({ width, children }: { width: string; children: ReactNode }) {
    return (
        <section
            data-stop
            className="relative h-full shrink-0 snap-center snap-always"
            style={{ width }}
        >
            {children}
        </section>
    );
}

// What can be done here, written over the floor. A phone held sideways has no
// floor to spare for it.
export function Hint({
    Icon,
    className,
    children,
}: {
    Icon: LucideIcon;
    className?: string;
    children: ReactNode;
}) {
    return (
        <p
            className={cn(
                "pointer-events-none absolute inset-x-0 top-[87%] flex justify-center [@media(max-height:500px)]:hidden",
                className
            )}
        >
            <span className="flex items-center gap-1.5 rounded-full bg-[#0a1628]/75 px-3 py-1 font-sans text-xs tracking-normal text-ink">
                <Icon aria-hidden className="size-4 text-gold" />
                {children}
            </span>
        </p>
    );
}

// The same arrows the castle's rooms are walked with.
function Arrow({
    to,
    hidden,
    onPress,
    className,
}: {
    to: "previous" | "next";
    hidden: boolean;
    onPress: () => void;
    className: string;
}) {
    const next = to === "next";
    const Icon = next ? ChevronRightIcon : ChevronLeftIcon;

    return (
        <button
            type="button"
            aria-label={next ? "Siguiente" : "Anterior"}
            aria-hidden={hidden}
            tabIndex={hidden ? -1 : 0}
            onClick={onPress}
            className={cn(
                "absolute z-30 flex size-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full",
                "border border-gold/50 bg-[#0a1628]/80 text-gold shadow-lg shadow-black/40 backdrop-blur-sm",
                "transition-opacity duration-300 hover:border-gold hover:text-gold-bright focus-visible:ring-2 focus-visible:ring-gold/60 focus-visible:outline-none",
                // Held sideways, the corner buttons take that edge to the top.
                next ? "right-3 [@media(max-height:500px)]:right-24" : "left-3",
                className,
                hidden && "pointer-events-none opacity-0"
            )}
        >
            <Icon aria-hidden className="size-7" />
        </button>
    );
}
