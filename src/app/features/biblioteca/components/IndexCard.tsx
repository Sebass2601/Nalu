import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/utils";

// The ink of the site is white, for its dark pages. Anything set in it is written
// in sepia on a card.
const SEPIA = {
    "--color-ink-bright": "#2b180b",
    "--color-ink-body": "#3d2816",
    "--color-ink-meta": "#6b4f35",
} as CSSProperties;

// A card from the library's index, cream with a red rule under its heading. What
// does not fit is scrolled inside it.
export function IndexCard({
    heading,
    pinned = false,
    className,
    children,
}: {
    heading: ReactNode;
    // Whether the heading stays put while the rest scrolls. It costs room.
    pinned?: boolean;
    className?: string;
    children: ReactNode;
}) {
    const head = (
        <div className="shrink-0 border-b-2 border-[#a8402f]/70 pt-4 pb-3 sm:pt-5">
            {heading}
        </div>
    );

    return (
        <div
            className={cn(
                "flex min-h-0 flex-col rounded-md bg-[linear-gradient(170deg,#f8efda,#efe1c1)] text-ink-bright shadow-[0_10px_30px_rgba(0,0,0,0.55),inset_0_0_30px_rgba(150,105,50,0.22)]",
                className
            )}
            style={SEPIA}
        >
            {pinned && <div className="px-4 sm:px-6">{head}</div>}
            <div
                data-scrolls
                // Its last lines fade out at the foot, so that a cut one does not
                // read as the end.
                className="min-h-0 overflow-y-auto overscroll-y-contain [mask-image:linear-gradient(#000_calc(100%-1.75rem),transparent)] px-4 pb-7 [scrollbar-color:rgba(107,79,53,0.5)_transparent] [scrollbar-width:thin] sm:px-6"
            >
                {!pinned && head}
                <div className="pt-3">{children}</div>
            </div>
        </div>
    );
}
