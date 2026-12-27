// Pure rules for `ScrollVideo`, kept apart so they can be tested without a browser.

/** Where the videos are: one standing still or one playing. */
export type Phase = { kind: "still"; index: number } | { kind: "playing"; index: number };

/** Forward (a swipe to the left, or the right arrow) or back. */
export type Direction = "next" | "previous";

/** What a swipe, an arrow or the end of a video leads to. */
export type Step = { kind: "slide"; to: number } | { kind: "phase"; phase: Phase } | { kind: "none" };

/**
 * The video beside `index` in `direction`. Forward from the last leads back to the
 * first (the castle); there is nothing before the castle.
 */
export function neighbor(index: number, direction: Direction, count: number): number | null {
    if (count <= 0) return null;
    if (direction === "next") return (index + 1) % count;
    return index > 0 ? index - 1 : null;
}

/**
 * The video to open on, from what was noted down on the last visit: the castle when
 * nothing was, or when it names a video the page no longer has.
 */
export function rememberedIndex(stored: string | null, count: number) {
    const index = stored == null || stored.trim() === "" ? Number.NaN : Number(stored);
    return Number.isInteger(index) && index >= 0 && index < count ? index : 0;
}

/** Every video in the order it is reached going forward from `start`, round to the one before it. */
export function orderFrom(start: number, count: number) {
    return Array.from({ length: count }, (_, i) => (start + i) % count);
}

/** How a video is found on arriving at it: a room plays from its start, the castle stands still. */
export function arrival(index: number): Phase {
    return index === 0 ? { kind: "still", index } : { kind: "playing", index };
}

/**
 * What going `direction` from `phase` leads to. Forward from the castle standing
 * still plays its approach in place, rather than sliding past it; everything else
 * slides to its neighbour, if it has one.
 */
export function stepFor(phase: Phase, direction: Direction, count: number): Step {
    if (direction === "next" && phase.kind === "still" && phase.index === 0 && count > 0) {
        return { kind: "phase", phase: { kind: "playing", index: 0 } };
    }
    const to = neighbor(phase.index, direction, count);
    return to == null || to === phase.index ? { kind: "none" } : { kind: "slide", to };
}

/**
 * What the end of a playing video leads to: the castle's approach carries straight
 * on into the first room; a room stays on its last frame.
 */
export function afterVideoEnds(phase: Phase, count: number): Step {
    if (phase.kind !== "playing") return { kind: "none" };
    if (phase.index === 0 && count > 1) return { kind: "slide", to: 1 };
    return { kind: "phase", phase: { kind: "still", index: phase.index } };
}

// Share of the screen a drag must cover to take on release.
const SWIPE_DISTANCE = 0.25;
// Speed (px/ms) at release that takes even a short drag: a flick.
const FLICK_SPEED = 0.4;
// A drag shorter than this (px) is never a flick, however fast.
const FLICK_MIN = 12;

/**
 * Whether a drag of `dx` px, released at `velocity` px/ms, moves on to the next
 * video rather than springing back. A long drag takes unless flicked back the
 * other way; a short one takes if flicked.
 */
export function swipeCompletes(dx: number, velocity: number, width: number) {
    const flickedBack = Math.abs(velocity) >= FLICK_SPEED && Math.sign(velocity) !== Math.sign(dx);
    if (Math.abs(dx) >= width * SWIPE_DISTANCE) return !flickedBack;
    return Math.abs(dx) >= FLICK_MIN && Math.abs(velocity) >= FLICK_SPEED && !flickedBack;
}

// Furthest a drag with nowhere to go can pull the video, as a share of the screen.
const RUBBER_LIMIT = 0.25;

/** How far a video gives way to a drag of `dx` px with nothing beyond it: less and less. */
export function rubberBand(dx: number, width: number) {
    if (dx === 0 || width <= 0) return 0;
    const limit = width * RUBBER_LIMIT;
    return Math.sign(dx) * limit * (1 - 1 / (Math.abs(dx) / limit / 2 + 1));
}

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

// Eases in and out, so a fade has no visible start or stop.
const smoothstep = (x: number) => x * x * (3 - 2 * x);

/**
 * Eases from 0 to 1 as `playhead` passes from `at` to `at + span`. An `at` of 0 (or
 * less) means there from the first frame, with no fade in.
 */
export function revealAmount(playhead: number, at: number, span: number) {
    if (at <= 0) return 1;
    if (span <= 0) return playhead >= at ? 1 : 0;
    return smoothstep(clamp01((playhead - at) / span));
}

type Size = { width: number; height: number };

/**
 * Where a point in a video frame (fractions of its width and height) lands on a
 * stage the video fills with `object-fit: cover`, in pixels from the stage's top left.
 */
export function coverPoint(point: { x: number; y: number }, frame: Size, stage: Size) {
    const scale = Math.max(stage.width / frame.width, stage.height / frame.height);
    return {
        left: (stage.width - frame.width * scale) / 2 + point.x * frame.width * scale,
        top: (stage.height - frame.height * scale) / 2 + point.y * frame.height * scale,
    };
}
