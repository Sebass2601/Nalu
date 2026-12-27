import type { CSSProperties } from "react";
import { FRAME_CORNER, FRAME_PROFILE } from "../lib/frameProfile";

// Pixels of public/gallery/frame.webp that make up each corner, as
// scripts/renderGalleryFrame.mjs reports them.
const CORNER_PX = 144;

const SIDES = ["top", "right", "bottom", "left"] as const;
type Side = (typeof SIDES)[number];

const OPPOSITE = { top: "bottom", right: "left", bottom: "top", left: "right" } as const;

const width = (n: number) => `calc(var(--frame) * ${n.toFixed(4)})`;

// The frame's wood, standing off the wall in real 3D.
//
// Its shape is made of flat strips, one per stretch of the profile on each side,
// each folded to its own slope and cut slantwise at the ends so they meet in a
// mitre at the corners, the way a joiner makes one. All of them carry the same
// picture of the whole frame, each showing its own part of it.
export function Moulding() {
    return (
        <>
            {/* Behind the joints, so what shows through a hairline gap is dark
                wood and not the bright wall. */}
            <span
                aria-hidden
                className="pointer-events-none absolute inset-px bg-[#1c0e07] backface-hidden"
                style={{ transform: lift(0.1) }}
            />
            {SIDES.map(side => (
                <OuterEdge key={side} side={side} />
            ))}
            {SIDES.flatMap(side =>
                FRAME_PROFILE.slice(1).map((_, index) => (
                    <Strip key={`${side}-${index}`} side={side} index={index} />
                ))
            )}
        </>
    );
}

/** Stands something `height` moulding widths off the wall. */
export function lift(height: number) {
    return `translateZ(${width(height - TURNING_POINT)})`;
}

// The painting turns about the middle of its thickness.
const TURNING_POINT = 0.35;

// Folds a flat face about the edge it is hinged on. A positive `angle` raises its
// far side towards the room.
function fold(side: Side, angle: number) {
    const sign = side === "top" || side === "right" ? 1 : -1;
    const axis = side === "top" || side === "bottom" ? "rotateX" : "rotateY";
    return `${axis}(${(sign * angle).toFixed(3)}deg)`;
}

function Strip({ side, index }: { side: Side; index: number }) {
    const [from, to] = [FRAME_PROFILE[index], FRAME_PROFILE[index + 1]];
    const across = to.inset - from.inset;
    const rise = to.height - from.height;
    const length = Math.hypot(across, rise);
    // The picture is of the frame seen from the front, so on a slope it is
    // stretched back to the length it covers.
    const stretch = length / across;
    const flat = side === "top" || side === "bottom";

    const a = width(from.inset);
    const b = width(to.inset);
    const farA = `calc(100% - ${a})`;
    const farB = `calc(100% - ${b})`;
    const shape = {
        top: `${a} 0, ${farA} 0, ${farB} 100%, ${b} 100%`,
        bottom: `${b} 0, ${farB} 0, ${farA} 100%, ${a} 100%`,
        left: `0 ${a}, 100% ${b}, 100% ${farB}, 0 ${farA}`,
        right: `0 ${b}, 100% ${a}, 100% ${farA}, 0 ${farB}`,
    }[side];

    const style: CSSProperties = {
        [side]: a,
        // A hair over, so that neighbours overlap instead of leaving a gap.
        [flat ? "height" : "width"]: `calc(${width(length)} + 0.5px)`,
        [flat ? "left" : "top"]: 0,
        [flat ? "right" : "bottom"]: 0,
        transformOrigin: side,
        transform: `${lift(from.height)} ${fold(side, (Math.atan2(rise, across) * 180) / Math.PI)}`,
        clipPath: `polygon(${shape})`,
    };

    const shift = `${side === "top" || side === "left" ? "-" : ""}1`;

    return (
        <span
            aria-hidden
            className="pointer-events-none absolute overflow-hidden backface-hidden"
            style={style}
        >
            <span
                className="absolute"
                style={{
                    [side]: 0,
                    [flat ? "left" : "top"]: 0,
                    width: "var(--painting-w)",
                    height: "var(--painting-h)",
                    border: `${width(FRAME_CORNER)} solid transparent`,
                    borderImage: `url(/gallery/frame.webp) ${CORNER_PX} round`,
                    transformOrigin: side,
                    transform: flat
                        ? `scaleY(${stretch.toFixed(4)}) translateY(calc(${a} * ${shift}))`
                        : `scaleX(${stretch.toFixed(4)}) translateX(calc(${a} * ${shift}))`,
                }}
            />
        </span>
    );
}

const EDGE_WOOD: Record<Side, string> = {
    top: "#5a3019",
    right: "#371b0e",
    bottom: "#210f07",
    left: "#432211",
};

// The side of the frame, from the wall up to where the moulding begins.
function OuterEdge({ side }: { side: Side }) {
    const { height } = FRAME_PROFILE[0];
    const flat = side === "top" || side === "bottom";

    return (
        <span
            aria-hidden
            className="pointer-events-none absolute backface-hidden"
            style={{
                [OPPOSITE[side]]: "100%",
                [flat ? "left" : "top"]: 0,
                [flat ? "right" : "bottom"]: 0,
                [flat ? "height" : "width"]: width(height),
                transformOrigin: OPPOSITE[side],
                transform: `${lift(height)} ${fold(OPPOSITE[side], -90)}`,
                background: EDGE_WOOD[side],
            }}
        />
    );
}
