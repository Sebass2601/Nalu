"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { cn } from "@/lib/utils";

// Once up, stays up at least this long, so a fast load fades rather than blinks.
const MIN_VISIBLE_MS = 300;

/**
 * The parallax pages' loading curtain (logo and ring, same fade out), held over
 * `ScrollVideo` until the videos it waits for are downloaded and decodable: the
 * opening ones when the page loads, or one the visitor has moved on to.
 *
 * Unlike `ParallaxCurtain` it has no 8-second backstop: it waits as long as the
 * downloads take, and leaves early only when `ready` is set because one failed.
 */
export function ScrollVideoCurtain({
    ready,
    progress,
    active,
    fadeIn = false,
}: {
    ready: boolean;
    /** How much has arrived, 0 to 1, written under the ring. Left out, only the ring turns. */
    progress?: number;
    /** False while the page is showing its desktop notice instead; the scroll is then left alone. */
    active: boolean;
    /** Fades in rather than starting opaque, for a curtain raised over a page already in use. */
    fadeIn?: boolean;
}) {
    const [phase, setPhase] = useState<"holding" | "leaving" | "gone">("holding");
    const mountedAt = useRef(0);

    useEffect(() => {
        mountedAt.current = performance.now();
    }, []);

    useEffect(() => {
        if (!ready) return;
        const remaining = MIN_VISIBLE_MS - (performance.now() - mountedAt.current);
        const timer = setTimeout(
            () => setPhase(current => (current === "holding" ? "leaving" : current)),
            Math.max(0, remaining),
        );
        return () => clearTimeout(timer);
    }, [ready]);

    // No scrolling under the curtain, so the videos start from where the page was.
    useEffect(() => {
        if (phase !== "holding" || !active) return;
        const root = document.documentElement;
        const previous = root.style.overflow;
        root.style.overflow = "hidden";
        return () => {
            root.style.overflow = previous;
        };
    }, [phase, active]);

    if (phase === "gone") return null;
    const leaving = phase === "leaving";

    return (
        <div
            role="status"
            // Panels such as the Samhain announcement wait while this attribute is on the page.
            data-curtain
            // Only the leaving fade ends it; the fade in also ends here.
            onAnimationEnd={e => {
                if (e.target === e.currentTarget && leaving) setPhase("gone");
            }}
            className={cn(
                "fixed inset-0 z-60 flex items-center justify-center bg-[#0a1628]",
                leaving
                    ? "pointer-events-none animate-curtain-leave"
                    : fadeIn && "animate-in duration-300 fade-in",
            )}
        >
            <span className="sr-only">Cargando</span>
            <div className={cn("flex flex-col items-center gap-7", leaving && "animate-curtain-mark-leave")}>
                <Image
                    src="/nalu_logo.png"
                    alt=""
                    width={128}
                    height={128}
                    loading="eager"
                    fetchPriority="high"
                    className="size-24 sm:size-28"
                />
                <span
                    aria-hidden
                    className="size-9 animate-ring-spin rounded-full border-2 border-gold/25 border-t-gold motion-reduce:animate-ring-pulse"
                />
                {progress != null && (
                    <span aria-hidden className="-mt-3 text-sm tracking-widest text-gold/80 tabular-nums">
                        {Math.round(progress * 100)}%
                    </span>
                )}
            </div>
        </div>
    );
}
