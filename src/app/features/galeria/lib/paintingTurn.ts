// How a painting turns under a finger. Angles in degrees, distances in pixels.
// Kept apart from the component so it can be tested without a browser.

// A drag of 360px turns it half way round.
const DEGREES_PER_PX = 0.5;
// Furthest it leans up or down: past this a flat thing shows only its edge.
const MAX_LEAN = 35;
// How far ahead (ms) a flick carries it.
const CARRY_MS = 260;

export type Angles = { x: number; y: number };

/** The angles after dragging `dx`, `dy` from where the finger took hold. */
export function turnBy(start: Angles, dx: number, dy: number): Angles {
    return {
        x: Math.min(MAX_LEAN, Math.max(-MAX_LEAN, start.x - dy * DEGREES_PER_PX)),
        y: start.y + dx * DEGREES_PER_PX,
    };
}

/**
 * Where it settles when let go at `velocity` px/ms: upright, and flat to the wall
 * showing its face or its back, whichever it was heading for.
 */
export function settle(angles: Angles, velocity: number): Angles {
    const heading = angles.y + velocity * DEGREES_PER_PX * CARRY_MS;
    return { x: 0, y: Math.round(heading / 180) * 180 };
}

/** The turn (0 to 1 of full width) its shadow on the wall is drawn at. */
export function shadowWidth(y: number) {
    return Math.max(0.12, Math.abs(Math.cos((y * Math.PI) / 180)));
}
