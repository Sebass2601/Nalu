"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { HandIcon } from "lucide-react";
import { ScrollVideoCurtain } from "@/components/ui/ScrollVideoCurtain";
import { cn } from "@/lib/utils";
import { loadWelcomeStill, loadWelcomeVideo, readyWelcomeVideo } from "./loadWelcomeVideo";

// The video that opens the visit to a hall.
//
// The Nalu mark covers the page until the video is here in full. Then it waits,
// asking to be touched: a press is what lets every browser play it with its voice.
// It always starts from the beginning, however far it had got last time.
export function WelcomeVideo({
    video,
    still,
    label,
    isCurrent,
}: {
    video: string;
    /** Its first frame. */
    still: string;
    /** What it shows, for screen readers. */
    label: string;
    isCurrent: boolean;
}) {
    const videoRef = useRef<HTMLVideoElement>(null);
    const [src, setSrc] = useState(() => readyWelcomeVideo(video));
    // Nothing to wait for on a second visit, so nothing to cover.
    const [hasCurtain] = useState(src == null);
    const [isPlaying, setIsPlaying] = useState(false);
    // Whether it has shown a moving picture since it was last wound back.
    const [hasStarted, setHasStarted] = useState(false);

    useEffect(() => {
        let isHere = true;
        void Promise.all([loadWelcomeVideo(video), loadWelcomeStill(still)]).then(([url]) => {
            if (isHere) setSrc(url);
        });
        return () => {
            isHere = false;
        };
    }, [video, still]);

    // Leaving it, for the next stop or for another page, stops it and winds it back.
    useEffect(() => {
        const player = videoRef.current;
        if (!isCurrent || player == null) return;
        return () => {
            player.pause();
            if (player.currentTime > 0) player.currentTime = 0;
            setHasStarted(false);
        };
    }, [isCurrent]);

    const toggle = () => {
        const player = videoRef.current;
        if (player == null) return;
        if (player.paused) player.play().catch(() => {});
        else player.pause();
    };

    return (
        <>
            {hasCurtain && <ScrollVideoCurtain ready={src != null} active />}
            <div
                // On a wide screen its floor would end in a straight cut against
                // the hall's, so from there down (`--floor`) its edges fade out.
                className="absolute inset-0 sm:[mask-image:linear-gradient(#000,#000),linear-gradient(90deg,transparent,#000_12%,#000_88%,transparent)] sm:[mask-position:top,bottom] sm:[mask-size:100%_var(--floor),100%_calc(100.1%-var(--floor))] sm:[mask-repeat:no-repeat]"
            >
                <video
                    ref={videoRef}
                    src={src}
                    playsInline
                    preload="auto"
                    disablePictureInPicture
                    aria-label={label}
                    onPlay={() => setIsPlaying(true)}
                    onPause={() => setIsPlaying(false)}
                    onTimeUpdate={event => {
                        if (event.currentTarget.currentTime > 0) setHasStarted(true);
                    }}
                    onEnded={event => {
                        event.currentTarget.currentTime = 0;
                        setHasStarted(false);
                    }}
                    className="absolute inset-0 size-full object-cover"
                />
                {/* Its first frame, over it until it moves. The video's own
                    `poster` would not come back once it had been played, and a
                    video wound back can be left blank (Safari). */}
                <Image
                    src={still}
                    alt=""
                    fill
                    unoptimized
                    loading="eager"
                    className={cn("object-cover", hasStarted && "hidden")}
                />
            </div>
            {/* The whole screen is the button: on a wide one it takes the
                bare wall to the left as well. */}
            <button
                type="button"
                onClick={toggle}
                tabIndex={isCurrent ? 0 : -1}
                aria-label={isPlaying ? "Pausar video" : undefined}
                className="group/play absolute inset-y-0 right-0 -left-[50cqw] z-20 cursor-pointer outline-none"
            >
                <span
                    className={cn(
                        "absolute top-[67%] right-[calc(var(--video-w)/2)] flex w-[min(17rem,66cqw)] translate-x-1/2 max-[359px]:w-[52cqw] max-[359px]:text-sm -translate-y-1/2 flex-col items-center gap-2 rounded-2xl border border-gold/60 bg-[#0a1628]/90 px-3 py-3 text-center text-base leading-snug font-semibold tracking-wide text-balance text-ink-bright shadow-xl sm:w-76 sm:text-xl shadow-black/50 transition-opacity duration-500 group-focus-visible/play:ring-2 group-focus-visible/play:ring-gold [@media(max-height:500px)]:py-2 [@media(max-height:500px)]:text-base",
                        (isPlaying || !isCurrent) && "opacity-0"
                    )}
                >
                    <HandIcon
                        aria-hidden
                        className="size-8 shrink-0 animate-pulse text-gold motion-reduce:animate-none [@media(max-height:500px)]:hidden"
                    />
                    Toca la pantalla para reproducir video
                </span>
            </button>
        </>
    );
}
