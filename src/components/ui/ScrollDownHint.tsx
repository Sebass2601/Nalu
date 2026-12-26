"use client";

import { useEffect, useState } from "react";
import { ChevronsLeftIcon, PointerIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { cinzel } from "./fonts";

// Whether this visit has already been told to swipe, per page. sessionStorage, as
// with the parallax pages' drag hint: once per visit, not once ever.
const HINT_SEEN = "nalu:scroll-video-hint-seen";

/**
 * The first-visit hint over `ScrollVideo`, in the style of the parallax pages'
 * "Desliza para explorar" band: swipe to the left to see the rooms. Fades in once
 * the videos are ready and retires at the first swipe or arrow.
 *
 * Named for the scroll it once asked for.
 */
export function ScrollDownHint({ ready, dismissed }: { ready: boolean; dismissed: boolean }) {
    const [visible, setVisible] = useState(false);

    useEffect(() => {
        if (!ready || dismissed) return;
        const key = `${HINT_SEEN}:${window.location.pathname}`;
        try {
            if (sessionStorage.getItem(key) != null) return;
        } catch {}

        // Opened on the next frame, so it fades in from the transparent state
        // the browser has already painted.
        const frame = requestAnimationFrame(() => setVisible(true));
        return () => cancelAnimationFrame(frame);
    }, [ready, dismissed]);

    // Answered by the first swipe or arrow, for the rest of the visit.
    useEffect(() => {
        if (!dismissed) return;
        try {
            sessionStorage.setItem(`${HINT_SEEN}:${window.location.pathname}`, "1");
        } catch {}
    }, [dismissed]);

    return (
        <div
            aria-hidden={!visible || dismissed}
            className={cn(
                "pointer-events-none absolute inset-x-0 bottom-0 z-30 flex h-96 flex-col items-center justify-end pb-24",
                "transition-opacity duration-700 ease-out",
                visible && !dismissed ? "opacity-100" : "opacity-0",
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
                <span className="indent-[0.06em] text-[19px] font-semibold tracking-[0.06em] whitespace-nowrap text-ink-bright uppercase min-[380px]:text-[21px] min-[380px]:tracking-[0.08em] min-[380px]:indent-[0.08em]">
                    Desliza a la izquierda
                </span>
                <span className="text-[15px] tracking-[0.12em] text-ink uppercase min-[380px]:text-base min-[380px]:tracking-[0.2em]">
                    para ver los tipos de curso
                </span>
                {/* A finger sweeping left, the way the gesture goes. */}
                <span aria-hidden className="mt-1 flex animate-swipe-left items-center text-ink motion-reduce:animate-none">
                    <ChevronsLeftIcon className="size-9" />
                    <PointerIcon className="size-12" />
                </span>
            </div>
        </div>
    );
}
