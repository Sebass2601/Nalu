"use client";

import { useEffect, useState } from "react";
import { ChevronsDownIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { cinzel } from "./fonts";

// Whether this visit has already been told to scroll, per page. sessionStorage, as
// with the parallax pages' drag hint: once per visit, not once ever.
const HINT_SEEN = "nalu:scroll-video-hint-seen";
// Scrolling this far, in pixels, counts as having answered the hint.
const SCROLL_SLOP = 24;

/**
 * The first-visit hint over `ScrollVideo`: the parallax pages' "Desliza para
 * explorar" band, pointing down instead of sideways. Fades in once the videos are
 * ready and retires as soon as the page is scrolled.
 */
export function ScrollDownHint({ ready }: { ready: boolean }) {
    const [visible, setVisible] = useState(false);

    useEffect(() => {
        if (!ready) return;
        const key = `${HINT_SEEN}:${window.location.pathname}`;
        try {
            if (sessionStorage.getItem(key) != null) return;
        } catch {}

        // Opened on the next frame, so it fades in from the transparent state
        // the browser has already painted.
        const frame = requestAnimationFrame(() => setVisible(true));
        const onScroll = () => {
            if (window.scrollY < SCROLL_SLOP) return;
            setVisible(false);
            try {
                sessionStorage.setItem(key, "1");
            } catch {}
            window.removeEventListener("scroll", onScroll);
        };
        window.addEventListener("scroll", onScroll, { passive: true });
        return () => {
            cancelAnimationFrame(frame);
            window.removeEventListener("scroll", onScroll);
        };
    }, [ready]);

    return (
        <div
            aria-hidden={!visible}
            className={cn(
                "pointer-events-none absolute inset-x-0 bottom-0 z-30 flex h-96 flex-col items-center justify-end pb-24",
                "transition-opacity duration-700 ease-out",
                visible ? "opacity-100" : "opacity-0",
            )}
        >
            {/* The blurred, darkened band, masked to fade out toward the top. */}
            <span
                aria-hidden
                className="absolute inset-0 bg-linear-to-t from-[#0a1628] via-[#0a1628]/85 to-transparent backdrop-blur-lg"
                style={{
                    maskImage: "linear-gradient(to top, #000 50%, transparent)",
                    WebkitMaskImage: "linear-gradient(to top, #000 50%, transparent)",
                }}
            />
            <div className={`${cinzel.className} relative flex w-full flex-col items-center gap-3 px-6 text-center`}>
                <span className="indent-[0.1em] text-[22px] font-semibold tracking-widest text-ink-bright uppercase min-[380px]:text-2xl">
                    Desliza hacia abajo
                </span>
                <span className="text-[15px] tracking-[0.2em] text-ink uppercase min-[380px]:text-base">para explorar los cursos</span>
                <ChevronsDownIcon
                    aria-hidden
                    className="mt-1 size-12 animate-drift-down text-ink motion-reduce:animate-none"
                />
            </div>
        </div>
    );
}
