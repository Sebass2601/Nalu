import { ArrowLeftIcon } from "lucide-react";
import Link from "next/link";

// The pill the buttons over a hall's picture are made of.
export const HALL_PILL =
    "absolute top-21 z-30 flex h-10 items-center gap-2 rounded-full border border-gold/50 bg-[#0a1628]/80 px-3.5 text-sm tracking-wider whitespace-nowrap text-ink shadow-lg shadow-black/40 backdrop-blur-sm transition-colors hover:border-gold hover:text-ink-bright focus-visible:ring-2 focus-visible:ring-gold/60 focus-visible:outline-none sm:px-4";

// The way out of a hall, in its top left corner. On a plate of its own: the
// picture behind is too busy for the bare words that lead back on other pages.
export function HallBackLink() {
    return (
        <Link href="/" className={`${HALL_PILL} left-3`}>
            <ArrowLeftIcon aria-hidden className="size-5 text-gold" />
            Volver al castillo
        </Link>
    );
}
