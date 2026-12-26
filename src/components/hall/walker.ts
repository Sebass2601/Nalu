// How a finger, a mouse wheel or a button moves the visitor along a `Hall`. Plain
// DOM, kept apart from React: nothing here is ever drawn.

// How long the wheel must rest (ms) before it moves the visitor another step.
const WHEEL_REST_MS = 150;
// How long a walk to another stop takes.
const WALK_MS = 420;
// How far (px) a finger goes before what it is doing is decided.
const DECIDE_PX = 6;
// A thumb swings in an arc, so a swipe along the hall often sets off quite
// slanted. Up to this many px up or down for each one sideways, it still counts.
const MAX_SLANT = 1.5;
// A swipe this long (px) takes the visitor on however slowly it is made, and a
// quick one (px/ms) with only a little of that. The hall has nothing else a finger
// going sideways could mean, so it takes very little.
const SWIPE_PX = 48;
const FLICK_PX = 12;
const FLICK_SPEED = 0.25;
// The stretch of a drag (ms) its speed at release is measured over.
const VELOCITY_WINDOW_MS = 100;

/** What a finger that has gone `dx`, `dy` is doing; null while it is too soon to say. */
export function headingOf(dx: number, dy: number) {
    if (Math.hypot(dx, dy) < DECIDE_PX) return null;
    return Math.abs(dy) <= Math.abs(dx) * MAX_SLANT ? "along" : "up-down";
}

/** Whether a swipe of `dx` px, let go at `velocity` px/ms, moves on or springs back. */
export function movesOn(dx: number, velocity: number) {
    const isQuick = Math.abs(velocity) >= FLICK_SPEED;
    if (isQuick && Math.sign(velocity) !== Math.sign(dx)) return false;
    return Math.abs(dx) >= (isQuick ? FLICK_PX : SWIPE_PX);
}

type Drag = {
    /** Where the finger came down, and where it was when the hall took it up. */
    x0: number;
    y0: number;
    xAlong: number;
    /** Where the hall was, and the stop the visitor was at or on the way to. */
    left: number;
    from: number;
    isAlong: boolean;
    samples: { x: number; t: number }[];
};

export type Walker = { goTo: (index: number) => void; stop: () => void };

const stopsOf = (scroller: HTMLElement) =>
    Array.from(scroller.querySelectorAll<HTMLElement>("[data-stop]"));

/** The stop nearest the middle of the screen. */
export function nearestStop(scroller: HTMLElement) {
    const middle = scroller.scrollLeft + scroller.clientWidth / 2;
    const distances = stopsOf(scroller).map(stop =>
        Math.abs(stop.offsetLeft + stop.offsetWidth / 2 - middle)
    );
    return Math.max(0, distances.indexOf(Math.min(...distances)));
}

// Fingers are followed here rather than left to the browser. It gave a slightly
// slanted swipe to whatever scrolls up and down under it, a list or a review,
// which then did not move either; and it sent back any slow swipe that fell short
// of half a screen. Trackpads and the keyboard still scroll the hall themselves,
// which is what its snap points are for.
export function startWalker(scroller: HTMLElement): Walker {
    let frame = 0;
    // The stop being walked to, if any.
    let aim: number | null = null;
    let drag: Drag | null = null;
    let lastTurn = Number.NEGATIVE_INFINITY;

    const halt = () => {
        cancelAnimationFrame(frame);
        aim = null;
    };

    const goTo = (index: number) => {
        const stops = stopsOf(scroller);
        const goal = Math.min(stops.length - 1, Math.max(0, index));
        const stop = stops[goal];
        if (stop == null) return;

        halt();
        aim = goal;
        const from = scroller.scrollLeft;
        const to = stop.offsetLeft + stop.offsetWidth / 2 - scroller.clientWidth / 2;
        const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        const start = performance.now();
        // Snapping would pull against every step of the way.
        scroller.style.scrollSnapType = "none";

        const tick = () => {
            const t = still ? 1 : Math.min(1, (performance.now() - start) / WALK_MS);
            scroller.scrollLeft = from + (to - from) * (1 - (1 - t) ** 3);
            if (t < 1) {
                frame = requestAnimationFrame(tick);
            } else {
                scroller.style.scrollSnapType = "";
                aim = null;
            }
        };
        tick();
    };

    const onTouchStart = (event: TouchEvent) => {
        // A second finger is a pinch, and one on a painting or a book turns it.
        const onItsOwn = (event.target as Element).closest("[data-turns]") != null;
        if (event.touches.length > 1 || onItsOwn) {
            if (drag != null) goTo(drag.from);
            drag = null;
            return;
        }
        const { clientX, clientY } = event.touches[0];
        drag = {
            x0: clientX,
            y0: clientY,
            xAlong: clientX,
            from: aim ?? nearestStop(scroller),
            left: scroller.scrollLeft,
            isAlong: false,
            samples: [{ x: clientX, t: event.timeStamp }],
        };
    };

    const onTouchMove = (event: TouchEvent) => {
        if (drag == null) return;
        const { clientX, clientY } = event.touches[0];

        if (!drag.isAlong) {
            const heading = headingOf(clientX - drag.x0, clientY - drag.y0);
            if (heading == null) return;
            // Not cancelable: the browser is already scrolling something with it.
            if (heading === "up-down" || !event.cancelable) {
                drag = null;
                return;
            }
            halt();
            scroller.style.scrollSnapType = "none";
            // From here on, so that it does not jump by what it took to decide.
            Object.assign(drag, { isAlong: true, xAlong: clientX, left: scroller.scrollLeft });
        }

        event.preventDefault();
        drag.samples.push({ x: clientX, t: event.timeStamp });
        while (
            drag.samples.length > 2 &&
            event.timeStamp - drag.samples[0].t > VELOCITY_WINDOW_MS
        ) {
            drag.samples.shift();
        }
        scroller.scrollLeft = drag.left - (clientX - drag.xAlong);
    };

    const onTouchEnd = (event: TouchEvent) => {
        const released = drag;
        drag = null;
        if (released == null || !released.isAlong) return;

        const { clientX } = event.changedTouches[0];
        const dx = clientX - released.x0;
        const first = released.samples[0];
        const elapsed = event.timeStamp - first.t;
        const velocity = elapsed > 0 ? (clientX - first.x) / elapsed : 0;
        const goesOn = event.type === "touchend" && movesOn(dx, velocity);
        goTo(released.from + (goesOn ? -Math.sign(dx) : 0));
    };

    // A mouse wheel only turns up and down, and the hall has nothing that way, so
    // each turn of it walks one stop. Over something that does scroll up and down,
    // like a list, it is left to do that.
    const onWheel = (event: WheelEvent) => {
        if (event.ctrlKey) return; // the page zoom
        if (Math.abs(event.deltaX) >= Math.abs(event.deltaY)) {
            // Sideways is already a scroll.
            if (aim != null) {
                halt();
                scroller.style.scrollSnapType = "";
            }
            return;
        }
        const inner = (event.target as Element).closest("[data-scrolls]");
        if (inner != null && inner.scrollHeight > inner.clientHeight) return;
        event.preventDefault();
        if (event.timeStamp - lastTurn > WHEEL_REST_MS) {
            goTo((aim ?? nearestStop(scroller)) + (event.deltaY > 0 ? 1 : -1));
        }
        lastTurn = event.timeStamp;
    };

    // Not React's handlers: those are passive, and could not stop the browser's
    // own scroll.
    const listening = new AbortController();
    const { signal } = listening;
    scroller.addEventListener("touchstart", onTouchStart, { signal, passive: true });
    scroller.addEventListener("touchmove", onTouchMove, { signal, passive: false });
    scroller.addEventListener("touchend", onTouchEnd, { signal });
    scroller.addEventListener("touchcancel", onTouchEnd, { signal });
    scroller.addEventListener("wheel", onWheel, { signal, passive: false });

    return {
        goTo,
        stop: () => {
            listening.abort();
            halt();
            scroller.style.scrollSnapType = "";
        },
    };
}
