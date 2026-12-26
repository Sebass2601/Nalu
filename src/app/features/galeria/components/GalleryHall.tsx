"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { ChevronLeftIcon, ChevronRightIcon, type LucideIcon, Rotate3dIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { Painting, type Cuadro } from "./Painting";
import { PaintingDetails } from "./PaintingDetails";
import { WelcomeVideo } from "./WelcomeVideo";

// How long the wheel must rest (ms) before it moves the visitor another step.
const WHEEL_REST_MS = 150;

const HALL = {
    // `cq` units inside are shares of the hall, which starts below the navbar.
    containerType: "size",
    // The video is 576x1024 and stands the full height of the hall; a screen
    // narrower than that crops its sides.
    "--video-w": "min(100cqw, 56.25cqh)",
    "--bay-w": "min(100cqw, max(34rem, 82cqh))",
} as CSSProperties;

// The Galería: one long wall walked along sideways, the video first and then the
// paintings, one stop each.
//
// The wall is a plain horizontal scroll with snap points, so fingers, trackpads
// and arrow keys all work the way they do everywhere else.
export function GalleryHall({ cuadros }: { cuadros: Cuadro[] }) {
    const scrollerRef = useRef<HTMLDivElement>(null);
    // The stop the visitor is at: 0 is the video, then one per painting.
    const [current, setCurrent] = useState(0);
    const [hasTurned, setHasTurned] = useState(false);
    const last = cuadros.length;

    const stops = () =>
        Array.from(
            scrollerRef.current?.querySelectorAll<HTMLElement>("[data-stop]") ?? []
        );

    const goTo = (index: number) => {
        const scroller = scrollerRef.current;
        const stop = stops()[index];
        if (scroller == null || stop == null) return;
        const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        scroller.scrollTo({
            left: stop.offsetLeft + stop.offsetWidth / 2 - scroller.clientWidth / 2,
            behavior: still ? "auto" : "smooth",
        });
    };

    const onScroll = () => {
        const scroller = scrollerRef.current;
        if (scroller == null) return;
        const middle = scroller.scrollLeft + scroller.clientWidth / 2;
        const distances = stops().map(stop =>
            Math.abs(stop.offsetLeft + stop.offsetWidth / 2 - middle)
        );
        setCurrent(distances.indexOf(Math.min(...distances)));
    };

    // A mouse wheel only turns up and down, and here there is nothing that way,
    // so each turn of it walks one stop.
    const step = useRef<(by: 1 | -1) => void>(() => {});
    useEffect(() => {
        step.current = by => goTo(current + by);
    });
    useEffect(() => {
        const scroller = scrollerRef.current;
        if (scroller == null) return;
        let lastTurn = Number.NEGATIVE_INFINITY;

        const onWheel = (event: WheelEvent) => {
            // Sideways is already a scroll, and Ctrl is the page zoom.
            if (event.ctrlKey || Math.abs(event.deltaX) >= Math.abs(event.deltaY)) return;
            event.preventDefault();
            if (event.timeStamp - lastTurn > WHEEL_REST_MS) {
                step.current(event.deltaY > 0 ? 1 : -1);
            }
            lastTurn = event.timeStamp;
        };
        // Not `onWheel`: React's is passive, and could not stop the page's own scroll.
        scroller.addEventListener("wheel", onWheel, { passive: false });
        return () => scroller.removeEventListener("wheel", onWheel);
    }, []);

    return (
        <div className="absolute inset-x-0 top-18 bottom-0 overflow-hidden" style={HALL}>
            <div
                ref={scrollerRef}
                onScroll={onScroll}
                tabIndex={0}
                role="region"
                aria-label="Pared de la galería"
                className="size-full snap-x snap-mandatory overflow-x-auto overflow-y-hidden overscroll-x-contain outline-none [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
                <div className="relative flex h-full w-max">
                    <Wall />

                    {/* Bare wall either side, so the first and last stops can
                        stand in the middle of a wide screen. */}
                    <div className="relative flex w-[calc((100cqw-var(--video-w))/2)] shrink-0 items-center justify-center">
                        <Frieze />
                        <p
                            aria-hidden
                            className="hidden -translate-y-[13cqh] text-center text-[#5a3115] uppercase [text-shadow:0_1px_0_rgba(255,226,180,0.45)] lg:block"
                        >
                            <span className="block text-2xl tracking-[0.3em]">Galería</span>
                            <span className="my-1 block text-lg tracking-[0.2em]">de</span>
                            <span className="block text-6xl font-semibold tracking-[0.08em]">Nalu</span>
                        </p>
                    </div>

                    <Stop width="var(--video-w)">
                        <WelcomeVideo isCurrent={current === 0} />
                        <Pilaster className="max-sm:hidden" />
                        {last > 0 && (
                            <Hint Icon={ChevronRightIcon}>Desliza para ver los cuadros</Hint>
                        )}
                    </Stop>

                    {cuadros.map((cuadro, index) => {
                        const isCurrent = current === index + 1;
                        return (
                            <Stop key={cuadro.id} width="var(--bay-w)">
                                <Pilaster />
                                <Frieze>Galería de Nalu</Frieze>
                                <div className="absolute inset-x-0 top-[38.5%] flex justify-center">
                                    <div className="-translate-y-1/2">
                                        <Painting
                                            cuadro={cuadro}
                                            isCurrent={isCurrent}
                                            isNear={Math.abs(current - index - 1) <= 2}
                                            onTurned={() => setHasTurned(true)}
                                        />
                                    </div>
                                </div>
                                <div className="absolute inset-x-0 top-[77%] flex justify-center">
                                    <PaintingDetails cuadro={cuadro} isCurrent={isCurrent} />
                                </div>
                                {!hasTurned && (
                                    <Hint Icon={Rotate3dIcon}>Arrastra el cuadro para girarlo</Hint>
                                )}
                            </Stop>
                        );
                    })}

                    <div
                        className="relative shrink-0"
                        style={{
                            width: `calc((100cqw - var(${last > 0 ? "--bay-w" : "--video-w"})) / 2)`,
                        }}
                    >
                        <Pilaster />
                        <Frieze />
                    </div>
                </div>
            </div>

            {/* The floor falls into shade at the screen's foot, where the small
                print is written in white. */}
            <span
                aria-hidden
                className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-linear-to-t from-[#1c0c03]/85 to-transparent"
            />
            <Arrow to="previous" hidden={current === 0} onPress={() => goTo(current - 1)} />
            <Arrow to="next" hidden={current >= last} onPress={() => goTo(current + 1)} />
        </div>
    );
}

// A place to stand: whatever hangs there comes to rest in the middle of the screen.
function Stop({ width, children }: { width: string; children: ReactNode }) {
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

// Plaster, seen close: a grain too fine to notice and flat without it.
const PLASTER = `url("data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240"><filter id="g"><feTurbulence type="fractalNoise" baseFrequency="0.035 0.05" numOctaves="4" stitchTiles="stitch"/><feColorMatrix type="saturate" values="0"/></filter><rect width="240" height="240" filter="url(#g)"/></svg>`
)}")`;

// The room itself, running behind everything from end to end. Its heights and
// colours are the video's own, so its picture and the wall read as one room: the
// skirting is at 67% of the height in both.
function Wall() {
    return (
        <div aria-hidden className="absolute inset-0">
            <div className="absolute inset-x-0 top-0 h-[67.2%] bg-[linear-gradient(180deg,#8f5d3b,#b0764c_35%,#b57b51_65%,#9b6743)]" />
            <div
                className="absolute inset-x-0 top-0 h-[67.2%] opacity-25 mix-blend-soft-light"
                style={{ backgroundImage: PLASTER }}
            />
            {/* Skirting board. */}
            <div className="absolute inset-x-0 top-[67.2%] h-[4%] bg-[linear-gradient(180deg,#6e4329,#d3a586_10%,#b98560_26%,#9a6a45_34%,#a77851_70%,#7a4f30_90%,#4e2a14)]" />
            {/* Polished floor, with the boards running along the wall and closing
                up towards it. */}
            <div className="absolute inset-x-0 top-[71.2%] bottom-0 bg-[linear-gradient(180deg,#7e4a22,#a86935_10%,#c07a42_35%,#d99a52_70%,#c98645)]" />
            <div className="absolute inset-x-0 top-[71.2%] bottom-0 bg-[linear-gradient(180deg,transparent_9%,#5a2c10_9%_9.6%,transparent_9.6%_21%,#5a2c10_21%_21.8%,transparent_21.8%_37%,#5a2c10_37%_38%,transparent_38%_58%,#5a2c10_58%_59.2%,transparent_59.2%_84%,#5a2c10_84%_85.4%,transparent_85.4%)] opacity-35" />
        </div>
    );
}

// The half column where one bay meets the next. It stands on the seam, so it also
// covers the edges of the video.
function Pilaster({ className }: { className?: string }) {
    return (
        <div
            aria-hidden
            className={cn(
                "pointer-events-none absolute top-0 left-0 z-10 h-[71.2%] w-[clamp(1.75rem,7cqmin,3.5rem)] -translate-x-1/2",
                className
            )}
        >
            <div className="absolute inset-0 bg-[repeating-linear-gradient(90deg,rgba(70,34,12,0.42)_0_2px,transparent_2px_5px,rgba(255,226,180,0.28)_5px_6px,transparent_6px_8px),linear-gradient(90deg,#7c4d2c,#d2a07a_30%,#e0b28c_45%,#b98058_70%,#6f4325)] shadow-[0_0_18px_4px_rgba(50,22,6,0.45)]" />
            {/* Capital and base. */}
            <div className="absolute -inset-x-[16%] top-[9%] h-[4.2%] bg-[linear-gradient(180deg,#f0c9a4,#c4906a_30%,#8a5a38_36%,#d9ab86_50%,#a06e48_85%,#5d351a)] shadow-[0_4px_8px_rgba(50,22,6,0.45)]" />
            <div className="absolute -inset-x-[16%] bottom-0 h-[7%] bg-[linear-gradient(180deg,#e6bb95,#a87650_18%,#d3a57f_30%,#b58259_80%,#5d351a)]" />
        </div>
    );
}

// The band of moulding along the top of the wall, with whatever is carved in it.
function Frieze({ children }: { children?: ReactNode }) {
    return (
        <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 top-0 flex h-[9%] items-center justify-center overflow-hidden border-b-2 border-[#5d351a] bg-[linear-gradient(180deg,#6d4023,#a06d46_20%,#b98560_24%,#a5714a_80%,#e0b28c_90%,#8a5a38)] shadow-[0_6px_12px_rgba(50,22,6,0.4)]"
        >
            <span className="text-[clamp(0.7rem,2.4cqh,1.25rem)] font-semibold tracking-[0.3em] text-[#4a2510] uppercase [text-shadow:0_1px_0_rgba(255,226,180,0.45)]">
                {children}
            </span>
        </div>
    );
}

// What can be done here, written over the floor. A phone held sideways has no
// floor to spare for it.
function Hint({ Icon, children }: { Icon: LucideIcon; children: ReactNode }) {
    return (
        <p className="pointer-events-none absolute inset-x-0 top-[87%] flex justify-center [@media(max-height:500px)]:hidden">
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
}: {
    to: "previous" | "next";
    hidden: boolean;
    onPress: () => void;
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
                "absolute top-[61%] z-30 flex size-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full",
                "border border-gold/50 bg-[#0a1628]/80 text-gold shadow-lg shadow-black/40 backdrop-blur-sm",
                "transition-opacity duration-300 hover:border-gold hover:text-gold-bright focus-visible:ring-2 focus-visible:ring-gold/60 focus-visible:outline-none",
                // Held sideways, the corner buttons take that edge to the top.
                next ? "right-3 [@media(max-height:500px)]:right-24" : "left-3",
                hidden && "pointer-events-none opacity-0"
            )}
        >
            <Icon aria-hidden className="size-7" />
        </button>
    );
}
