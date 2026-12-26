// Pure rules for `ScrollVideo`, kept apart so they can be tested without a browser.

/**
 * Where the videos are: one standing still or playing, or a dark-blue transition
 * from one to the next that ends with the next playing or standing still.
 */
export type Phase =
    | { kind: "still"; index: number }
    | { kind: "playing"; index: number }
    | { kind: "transition"; from: number; to: number; then: "play" | "still" };

const next = (index: number, count: number) => (index + 1) % count;

// Leaving a video for the next: the first video (the castle) is only ever arrived
// at standing still, so the loop rests there until the next tap.
function moveOn(from: number, count: number): Phase {
    const to = next(from, count);
    return { kind: "transition", from, to, then: to === 0 ? "still" : "play" };
}

/**
 * What a tap on the screen leads to. The castle standing still starts playing; any
 * other video, playing or finished, gives way to the next. Taps during a transition
 * are ignored, so two in a row cannot skip a room.
 */
export function afterTap(phase: Phase, count: number): Phase {
    if (phase.kind === "transition" || count <= 0) return phase;
    if (phase.kind === "still" && phase.index === 0) return { kind: "playing", index: 0 };
    return moveOn(phase.index, count);
}

/**
 * What the end of a playing video leads to: the castle carries straight on into the
 * first room; every other video stays on its last frame until the next tap.
 */
export function afterVideoEnds(phase: Phase, count: number): Phase {
    if (phase.kind !== "playing") return phase;
    if (phase.index === 0 && count > 1) return moveOn(0, count);
    return { kind: "still", index: phase.index };
}

/** Where a finished transition leaves the incoming video. */
export function afterTransition(phase: Extract<Phase, { kind: "transition" }>): Phase {
    return phase.then === "play" ? { kind: "playing", index: phase.to } : { kind: "still", index: phase.to };
}

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

// Eases in and out, so a fade has no visible start or stop.
const smoothstep = (x: number) => x * x * (3 - 2 * x);

// Share of a transition spent fading out, and where fading in starts; the gap between
// is solid blue.
const FADE_OUT_END = 0.4;
const FADE_IN_START = 0.6;

/** A point in the solid blue middle of a transition, where it can wait unseen. */
export const HOLD_POINT = (FADE_OUT_END + FADE_IN_START) / 2;

/**
 * How far through a transition (`t`, 0 to 1) the outgoing video has faded (`out`,
 * 1 to 0) and the incoming one has appeared (`into`, 0 to 1), and how deep the
 * screen is in the dark blue between them (`dip`, 1 at solid blue).
 */
export function dissolve(t: number) {
    const x = clamp01(t);
    const out = 1 - smoothstep(clamp01(x / FADE_OUT_END));
    const into = smoothstep(clamp01((x - FADE_IN_START) / (1 - FADE_IN_START)));
    return { out, into, dip: 1 - Math.max(out, into) };
}

/** Eases from 0 to 1 as `playhead` passes from `at` to `at + span`. */
export function revealAmount(playhead: number, at: number, span: number) {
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
