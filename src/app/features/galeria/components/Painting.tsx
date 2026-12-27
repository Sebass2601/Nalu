"use client";

import Image from "next/image";
import { useRef, type CSSProperties } from "react";
import { useTurn } from "@/components/hall/useTurn";
import { CANVAS_HEIGHT } from "../lib/frameProfile";
import { lift, Moulding } from "./Moulding";

export type Cuadro = {
    id: string;
    title: string;
    owner: string;
    description: string | null;
    imageUrl: string;
    width: number;
    height: number;
};

// Flat to the wall, showing its face or its back.
const RESTS = [{ x: 0, y: 0 }, { x: 0, y: 180 }];

// One painting on the wall, in real 3D: the canvas, the moulding round it (see
// Moulding) and a back.
//
// Everything is measured from the moulding's width (`--frame`) and the canvas's
// width, the largest that keeps the picture's own shape within the space on the
// wall. `cq` units are the hall's (see GalleryHall).
export function Painting({
    cuadro,
    isCurrent,
    isNear,
    onTurned,
}: {
    cuadro: Cuadro;
    isCurrent: boolean;
    // Close enough along the wall to be seen soon: only then is its picture
    // fetched and its moulding, some two dozen pieces, put together.
    isNear: boolean;
    onTurned: () => void;
}) {
    const stageRef = useRef<HTMLDivElement>(null);
    const handlers = useTurn(stageRef, { isCurrent, rests: RESTS, onTurned });
    const ratio = cuadro.width / cuadro.height;

    const size = {
        "--frame": "clamp(0.875rem, 5.5cqmin, 2.5rem)",
        "--art-w": `min(min(74cqw, 38rem) - 2 * var(--frame), (46cqh - 2 * var(--frame)) * ${ratio})`,
        "--painting-w": "calc(var(--art-w) + 2 * var(--frame))",
        "--painting-h": `calc(var(--art-w) / ${ratio} + 2 * var(--frame))`,
        width: "var(--painting-w)",
        height: "var(--painting-h)",
    } as CSSProperties;

    return (
        <div ref={stageRef} className="group/painting relative" style={size}>
            {/* The lamp's light on the wall, and the painting's shadow in it. */}
            <span
                aria-hidden
                className="pointer-events-none absolute -inset-x-[32%] -top-[30%] -bottom-[42%] bg-[radial-gradient(closest-side,rgba(255,214,140,0.85),rgba(255,196,115,0.4)_55%,transparent)]"
            />
            <span
                aria-hidden
                className="pointer-events-none absolute inset-x-0 top-[4%] -bottom-[4%] bg-[#2a1204]/70 blur-lg transition-[opacity,translate] duration-300 group-data-held/painting:translate-y-5 group-data-held/painting:opacity-60"
                style={{ transform: "scaleX(var(--shadow, 1))" }}
            />
            <PictureLamp />

            <div
                {...handlers}
                data-turns
                // `touch-none`: a finger on the painting turns it, and one on the
                // wall around it walks along the hall.
                className="relative size-full cursor-grab touch-none select-none active:cursor-grabbing"
                style={{ perspective: "max(60rem, 150cqmin)" }}
            >
                <div
                    className="relative size-full transform-3d"
                    style={{ transform: "rotateX(var(--turn-x, 0deg)) rotateY(var(--turn-y, 0deg))" }}
                >
                    <Canvas cuadro={cuadro} isNear={isNear} />
                    {isNear && <Moulding />}
                    <Back title={cuadro.title} owner={cuadro.owner} />
                </div>
            </div>
        </div>
    );
}

function Canvas({ cuadro, isNear }: { cuadro: Cuadro; isNear: boolean }) {
    return (
        <div
            // Linen, for a PNG with see-through parts.
            className="absolute overflow-hidden bg-[#efe3cd] backface-hidden"
            style={{
                // Tucked a little under the slip, so no gap opens as it turns.
                inset: "calc(var(--frame) * 0.97)",
                transform: lift(CANVAS_HEIGHT),
            }}
        >
            <Image
                src={cuadro.imageUrl}
                alt={cuadro.title}
                fill
                sizes="(max-width: 640px) 78vw, 36rem"
                loading={isNear ? "eager" : "lazy"}
                draggable={false}
                className="object-cover"
            />
            {/* The moulding's shadow on the canvas, and a sheen of varnish that
                slides across as it turns. */}
            <span
                aria-hidden
                className="absolute inset-0 shadow-[inset_0_6px_14px_rgba(20,8,0,0.65),inset_0_0_6px_rgba(20,8,0,0.5)]"
            />
            <span
                aria-hidden
                className="absolute inset-y-0 -inset-x-full bg-[linear-gradient(105deg,transparent_44%,rgba(255,255,255,0.28)_50%,transparent_56%)]"
                style={{ transform: "translateX(var(--sheen, -35%))" }}
            />
        </div>
    );
}

// What nobody sees in a museum: the raw canvas on its stretcher, with a label
// saying what it is and whose.
function Back({ title, owner }: { title: string; owner: string }) {
    return (
        <div
            aria-hidden
            className="absolute inset-0 grid place-items-center bg-[linear-gradient(100deg,#4a2817,#5e351e_30%,#4e2b18_55%,#57311b)] backface-hidden"
            style={{ transform: `${lift(0)} rotateY(180deg)` }}
        >
            <span
                className="absolute bg-[repeating-linear-gradient(0deg,rgba(90,60,25,0.16)_0_1px,transparent_1px_3px),repeating-linear-gradient(90deg,rgba(90,60,25,0.16)_0_1px,transparent_1px_3px)] bg-[#cdb58c] shadow-[inset_0_0_18px_rgba(50,25,5,0.7)]"
                style={{ inset: "var(--frame)" }}
            />
            {/* The stretcher's upright. */}
            <span className="absolute inset-y-(--frame) left-1/2 w-[calc(var(--frame)*0.6)] -translate-x-1/2 bg-[linear-gradient(90deg,#a87238,#8a5826)] shadow-[3px_0_6px_rgba(40,18,2,0.5)]" />
            <span className="relative max-w-[calc(100%-2.6*var(--frame))] rounded-[2px] bg-[#f4ead2] px-3 py-2 text-center text-[#3a2410] shadow-[0_2px_5px_rgba(40,18,2,0.5)]">
                <span className="line-clamp-3 text-sm leading-tight font-semibold wrap-break-word">
                    {title}
                </span>
                <span className="mt-1 line-clamp-2 border-t border-[#3a2410]/25 pt-1 font-sans text-xs leading-tight tracking-normal wrap-break-word">
                    Autor: {owner}
                </span>
            </span>
        </div>
    );
}

// The brass lamp over each painting, the same as the one in the opening video.
function PictureLamp() {
    return (
        <span
            aria-hidden
            className="pointer-events-none absolute bottom-[calc(100%+1.4cqh)] left-1/2 flex w-[46%] -translate-x-1/2 flex-col items-center"
        >
            <span className="h-[1.6cqh] w-[12%] rounded-t-sm bg-[linear-gradient(90deg,#6b430f,#e0b55a_45%,#7d5116)]" />
            <span className="h-[max(5px,1.1cqh)] w-full rounded-full bg-[linear-gradient(180deg,#ffe9ad,#c38d35_40%,#5f3a0c)] shadow-[0_3px_14px_3px_rgba(255,226,160,0.85)]" />
        </span>
    );
}
