// How a painting or a book turns under a finger. Angles in degrees, distances in pixels.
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
 * Where it settles when let go at `velocity` px/ms: the one of its `rests` it was
 * heading for, by the shortest way round.
 */
export function settle(angles: Angles, velocity: number, rests: readonly Angles[]): Angles {
    const heading = angles.y + velocity * DEGREES_PER_PX * CARRY_MS;
    const nearest = rests.map(rest => ({
        x: rest.x,
        y: rest.y + Math.round((heading - rest.y) / 360) * 360,
    }));
    return nearest.reduce((best, rest) =>
        Math.abs(rest.y - heading) < Math.abs(best.y - heading) ? rest : best
    );
}

/** The turn (0 to 1 of full width) a flat thing's shadow on the wall is drawn at. */
export function shadowWidth(y: number) {
    return Math.max(0.12, Math.abs(Math.cos((y * Math.PI) / 180)));
}
