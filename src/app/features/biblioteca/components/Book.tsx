"use client";

import Image from "next/image";
import { useRef, type CSSProperties, type ReactNode } from "react";
import { useTurn } from "@/components/hall/useTurn";
import { cn } from "@/lib/utils";
import { letteringOn } from "../lib/coverColor";

export type Libro = {
    id: string;
    title: string;
    author: string;
    description: string;
    amazonUrl: string | null;
    imageUrl: string;
    width: number;
    height: number;
    color: string;
};

// Seen a little from above, with the spine showing beside the cover or the back.
const RESTS = [{ x: -5, y: 28 }, { x: -5, y: 152 }];
// Side-on, as on a shelf, until someone comes to it.
const AWAY = { x: -5, y: 74 };

const cover = (mix: string) => `color-mix(in oklab, var(--cover), ${mix})`;

// Cloth: the weave of a hardcover, too fine to notice and flat without it.
const CLOTH =
    "repeating-linear-gradient(0deg,rgba(0,0,0,0.07) 0 1px,transparent 1px 2px),repeating-linear-gradient(90deg,rgba(255,255,255,0.05) 0 1px,transparent 1px 2px)";

// One book in real 3D: two boards, a spine and the block of pages between them,
// bound in the cover's own colour (`--cover`).
//
// Its shape is the cover picture's, at the largest size that fits `--max-w` by
// `--max-h`, which the caller sets.
export function Book({
    libro,
    isCurrent,
    isNear,
    onTurned,
}: {
    libro: Libro;
    isCurrent: boolean;
    // Close enough along the hall to be seen soon: only then is it put together
    // and its cover fetched.
    isNear: boolean;
    onTurned: () => void;
}) {
    const stageRef = useRef<HTMLDivElement>(null);
    const handlers = useTurn(stageRef, {
        isCurrent,
        rests: RESTS,
        away: AWAY,
        onTurned,
    });
    const ratio = libro.width / libro.height;

    const style = {
        "--cover": libro.color,
        "--lettering": letteringOn(libro.color),
        "--w": `min(var(--max-w), var(--max-h) * ${ratio})`,
        "--h": `calc(var(--w) / ${ratio})`,
        "--d": "calc(min(var(--w), var(--h)) * 0.2)",
        // A board's thickness, and how far it stands out past the pages.
        "--board": "max(2px, var(--d) * 0.08)",
        "--lip": "calc(var(--d) * 0.1)",
        width: "var(--w)",
        height: "var(--h)",
    } as CSSProperties;

    return (
        <div ref={stageRef} className="group/book relative" style={style}>
            {/* Its shadow on the desk. */}
            <span
                aria-hidden
                className="pointer-events-none absolute -inset-x-[14%] -bottom-[4%] h-[9%] rounded-[50%] bg-black/75 blur-md transition-opacity duration-300 group-data-held/book:opacity-50"
            />
            <div
                {...handlers}
                data-turns
                role="img"
                aria-label={`Portada de ${libro.title}`}
                // `touch-none`: a finger on the book turns it, and one beside it
                // walks along the hall.
                className="relative size-full cursor-grab touch-none transition-[translate] duration-300 select-none group-data-held/book:-translate-y-2 active:cursor-grabbing"
                style={{ perspective: "calc(var(--h) * 4)" }}
            >
                <div
                    className="relative size-full transform-3d"
                    style={{
                        transform: `rotateX(var(--turn-x, ${AWAY.x}deg)) rotateY(var(--turn-y, ${AWAY.y}deg))`,
                    }}
                >
                    {isNear && (
                        <>
                            <Board side={1} />
                            <Board side={-1} />
                            <Pages />
                            <Front libro={libro} />
                            <Back libro={libro} />
                            <Spine libro={libro} />
                        </>
                    )}
                </div>
            </div>
        </div>
    );
}

function Face({
    className,
    style,
    children,
}: {
    className?: string;
    style: CSSProperties;
    children?: ReactNode;
}) {
    return (
        <span
            aria-hidden
            className={cn("absolute block backface-hidden", className)}
            style={style}
        >
            {children}
        </span>
    );
}

function Front({ libro }: { libro: Libro }) {
    return (
        <Face
            className="inset-0 overflow-hidden rounded-r-[2px]"
            style={{ background: "var(--cover)", transform: "translateZ(calc(var(--d) / 2))" }}
        >
            <Image
                src={libro.imageUrl}
                alt=""
                fill
                sizes="(max-width: 640px) 60vw, 28rem"
                loading="eager"
                draggable={false}
                className="object-cover"
            />
            {/* The groove the board opens on, and a sheen that slides across it
                as it turns. */}
            <span className="absolute inset-0 bg-[linear-gradient(90deg,rgba(0,0,0,0.35),rgba(255,255,255,0.2)_1.5%,transparent_3%,rgba(0,0,0,0.3)_5.5%,rgba(255,255,255,0.14)_7%,transparent_9%)] shadow-[inset_-1px_0_1px_rgba(0,0,0,0.35),inset_0_1px_1px_rgba(255,255,255,0.2)]" />
            <span
                className="absolute inset-y-0 -inset-x-full bg-[linear-gradient(105deg,transparent_42%,rgba(255,255,255,0.22)_50%,transparent_58%)]"
                style={{ transform: "translateX(var(--sheen, 0%))" }}
            />
        </Face>
    );
}

function Back({ libro }: { libro: Libro }) {
    return (
        <Face
            className="inset-0 grid place-items-center rounded-l-[2px] text-(--lettering)"
            style={{
                background: `linear-gradient(270deg,rgba(0,0,0,0.35),rgba(255,255,255,0.16) 1.5%,transparent 3%,rgba(0,0,0,0.3) 5.5%,rgba(255,255,255,0.1) 7%,transparent 9%), ${CLOTH}, var(--cover)`,
                transform: "rotateY(180deg) translateZ(calc(var(--d) / 2))",
            }}
        >
            <span className="absolute inset-[7%] right-[13%] border border-current opacity-60" />
            <span className="flex w-[62%] flex-col gap-1 text-center leading-tight">
                <span className="line-clamp-4 text-[length:calc(var(--w)*0.075)] font-semibold wrap-break-word">
                    {libro.title}
                </span>
                <span className="line-clamp-2 font-sans text-[length:calc(var(--w)*0.052)] tracking-normal wrap-break-word opacity-80">
                    {libro.author}
                </span>
            </span>
        </Face>
    );
}

// Lettering as large as the spine's thickness allows and its length leaves room for:
// `share` is how much of its height the words have, `em` how wide a letter is.
// Past the smallest size worth printing they are cut short.
function lettering(
    text: string,
    { size, share, em }: { size: number; share: number; em: number }
) {
    const fitting = (share / (text.length * em)).toFixed(4);
    return `clamp(var(--d) * ${size / 2}, var(--h) * ${fitting}, var(--d) * ${size})`;
}

// Written from the foot up, as Spanish spines are.
function Spine({ libro }: { libro: Libro }) {
    return (
        <Face
            className="inset-y-0 overflow-hidden text-(--lettering)"
            style={{
                width: "var(--d)",
                left: "calc(var(--d) / -2)",
                // Rounded: it catches the light down its middle.
                background: `linear-gradient(90deg,rgba(0,0,0,0.5),rgba(0,0,0,0.12) 22%,rgba(255,255,255,0.2) 48%,rgba(0,0,0,0.1) 76%,rgba(0,0,0,0.42)), ${CLOTH}, var(--cover)`,
                transform: "rotateY(-90deg)",
            }}
        >
            {["top-[5%]", "bottom-[5%]"].map(at => (
                <span
                    key={at}
                    className={cn("absolute inset-x-0 h-[1.6%] border-y border-current opacity-70", at)}
                />
            ))}
            {/* Not `inset-x` and `inset-y`, which swap over in vertical writing. */}
            <span className="absolute top-[9%] right-0 bottom-[9%] left-0 flex rotate-180 items-center justify-between gap-[6%] overflow-hidden whitespace-nowrap [writing-mode:vertical-rl]">
                <span
                    className="min-h-0 truncate leading-none font-semibold"
                    style={{ fontSize: lettering(libro.title, { size: 0.4, share: 0.5, em: 0.78 }) }}
                >
                    {libro.title}
                </span>
                <span
                    className="max-h-[36%] shrink-0 truncate font-sans leading-none tracking-normal opacity-85"
                    style={{ fontSize: lettering(libro.author, { size: 0.26, share: 0.27, em: 0.56 }) }}
                >
                    {libro.author}
                </span>
            </span>
        </Face>
    );
}

// The inside and the three thin edges of a cover board: the front one at `side` 1,
// the back one at -1. Its outside is drawn by `Front` and `Back`.
function Board({ side }: { side: 1 | -1 }) {
    const middle = `translateZ(calc((var(--d) - var(--board)) / 2 * ${side}))`;
    const half = "calc(var(--board) / -2)";

    return (
        <>
            <Face
                className="inset-0"
                style={{
                    background: cover("#1a0d05 45%"),
                    transform: `translateZ(calc((var(--d) / 2 - var(--board)) * ${side})) ${side === 1 ? "rotateY(180deg)" : ""}`,
                }}
            />
            <Face
                className="inset-y-0"
                style={{
                    width: "var(--board)",
                    right: half,
                    background: cover("black 22%"),
                    transform: `${middle} rotateY(90deg)`,
                }}
            />
            <Face
                className="inset-x-0"
                style={{
                    height: "var(--board)",
                    top: half,
                    background: cover("white 18%"),
                    transform: `${middle} rotateX(90deg)`,
                }}
            />
            <Face
                className="inset-x-0"
                style={{
                    height: "var(--board)",
                    bottom: half,
                    background: cover("black 50%"),
                    transform: `${middle} rotateX(-90deg)`,
                }}
            />
        </>
    );
}

// The block of pages, seen on the three sides that are not bound.
function Pages() {
    const thick = "calc(var(--d) - 2 * var(--board))";
    const leaves = (angle: number) =>
        `repeating-linear-gradient(${angle}deg,rgba(110,75,35,0.34) 0 1px,transparent 1px 3px),linear-gradient(${angle}deg,#b99c6c,#f3e6c8 18%,#efe0bd 82%,#a88a5a)`;

    return (
        <>
            <Face
                className="inset-y-(--lip)"
                style={{
                    width: thick,
                    right: `calc(var(--lip) - ${thick} / 2)`,
                    background: leaves(90),
                    transform: "rotateY(90deg)",
                }}
            />
            <Face
                className="right-(--lip) left-0"
                style={{
                    height: thick,
                    top: `calc(var(--lip) - ${thick} / 2)`,
                    background: leaves(0),
                    transform: "rotateX(90deg)",
                }}
            />
            <Face
                className="right-(--lip) left-0"
                style={{
                    height: thick,
                    bottom: `calc(var(--lip) - ${thick} / 2)`,
                    background: leaves(0),
                    transform: "rotateX(-90deg)",
                }}
            />
        </>
    );
}
