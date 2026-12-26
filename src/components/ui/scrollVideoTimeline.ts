// Pure sums for `ScrollVideo`, kept apart so they can be tested without a browser.

export type VideoLayer = {
    /** How far through its own video this layer should be, 0 to 1. */
    playhead: number;
    opacity: number;
    /** Blur radius in pixels. */
    blur: number;
    visible: boolean;
    /** How fully this is the video on screen, 0 to 1: rises as it fades in, falls as it fades out. */
    presence: number;
    /** Hidden but next to the one on screen, so it should already be parked at `playhead`. */
    standby: boolean;
};

export type LoopFrame = {
    layers: VideoLayer[];
    /** How deep into a dark-blue transition the screen is, 0 (none) to 1 (solid blue). */
    dip: number;
};

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

// Eases in and out, so a fade has no visible start or stop.
const smoothstep = (x: number) => x * x * (3 - 2 * x);

// Share of a transition spent fading out, and where fading in starts; the gap between
// is solid blue.
const FADE_OUT_END = 0.4;
const FADE_IN_START = 0.6;

/** How far a section has been scrolled through, 0 at its top to 1 at its end. */
export function scrollProgress(sectionTop: number, sectionHeight: number, viewportHeight: number) {
    const scrollable = sectionHeight - viewportHeight;
    if (scrollable <= 0) return 0;
    return clamp01(-sectionTop / scrollable);
}

/**
 * What each of `count` stacked videos should show at `position` on a loop.
 *
 * The loop is one stretch per video, each followed by a transition `transition`
 * times as long, the last of which leads back into the first video. Positions wrap:
 * 0, 1 and 2 are all the first frame of the first video. In a transition the
 * outgoing video, frozen on its last frame, blurs and fades into the dark-blue
 * stage, holds there, and the incoming one, frozen on its first frame, fades and
 * sharpens out of it.
 */
export function loopLayers(
    position: number,
    count: number,
    { transition, maxBlur }: { transition: number; maxBlur: number },
): LoopFrame {
    if (count <= 0) return { layers: [], dip: 0 };
    const slot = 1 + Math.max(0, transition);
    const along = (position - Math.floor(position)) * count * slot;
    const current = Math.min(count - 1, Math.floor(along / slot));
    const local = along - current * slot;
    const next = (current + 1) % count;
    const previous = (current - 1 + count) % count;

    // Hidden by default, with the neighbours parked where they will be needed:
    // the next one at its start, the previous one (for scrolling back) at its end.
    const layers: VideoLayer[] = Array.from({ length: count }, (_, i) => ({
        playhead: i === previous && i !== next ? 1 : 0,
        opacity: 0,
        blur: maxBlur,
        visible: false,
        presence: 0,
        standby: i === next || i === previous,
    }));

    if (local < 1 || slot === 1) {
        layers[current] = { playhead: clamp01(local), opacity: 1, blur: 0, visible: true, presence: 1, standby: false };
        return { layers, dip: 0 };
    }

    const t = clamp01((local - 1) / (slot - 1));
    const out = 1 - smoothstep(clamp01(t / FADE_OUT_END));
    const into = smoothstep(clamp01((t - FADE_IN_START) / (1 - FADE_IN_START)));
    const outgoing: VideoLayer = {
        playhead: 1,
        opacity: out,
        blur: (1 - out) * maxBlur,
        visible: out > 0,
        presence: out,
        standby: true,
    };
    const incoming: VideoLayer = {
        playhead: 0,
        opacity: into,
        blur: (1 - into) * maxBlur,
        visible: into > 0,
        presence: into,
        standby: true,
    };
    // With a single video both halves are the same element.
    if (next === current) layers[current] = t < 0.5 ? outgoing : incoming;
    else {
        layers[current] = outgoing;
        layers[next] = incoming;
    }
    return { layers, dip: 1 - Math.max(out, into) };
}

/** The position (as in `loopLayers`) at which video `index` starts, on its first frame. */
export function videoStart(index: number, count: number) {
    return count > 0 ? index / count : 0;
}

/**
 * The position (as in `loopLayers`) past which video `index` is on screen: partway
 * into the transition before it, where it begins to fade in. The first video is
 * needed from the top.
 */
export function revealPosition(index: number, count: number, transition: number) {
    if (index <= 0 || count <= 0) return 0;
    const slot = 1 + Math.max(0, transition);
    return ((index - 1) * slot + 1 + FADE_IN_START * (slot - 1)) / (count * slot);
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
