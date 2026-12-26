"use client";

import {
    useEffect,
    useRef,
    type MouseEvent,
    type PointerEvent,
    type RefObject,
} from "react";
import { flushSync } from "react-dom";
import { rubberBand, swipeCompletes } from "@/components/ui/scrollVideoTimeline";

// The castle's own figures (see ScrollVideo), so both slide alike.
const SLIDE_MS = 420;
const MIN_SLIDE_MS = 160;
const SPRING_MS = 260;
// How far a finger must move (px) before it counts as a drag, and which way.
const DRAG_SLOP = 10;
// The stretch of a drag (ms) its speed at release is measured over.
const VELOCITY_WINDOW_MS = 100;
// How long after a drag (ms) a click is taken to be the drag's own, and ignored.
const CLICK_AFTER_DRAG_MS = 500;

// The space between two pages side by side.
export const SLIDE_GAP = 16;

export type Step = 1 | -1;

type Drag = {
    id: number;
    x0: number;
    y0: number;
    axis: "x" | "y" | null;
    samples: { x: number; t: number }[];
};

type Slide = {
    from: number;
    to: number;
    start: number;
    duration: number;
    done: () => void;
};

// Moves a strip of pages sideways under the finger, as the castle does with its
// rooms: the neighbour comes in alongside, and letting go short springs back.
//
// The strip is moved by hand rather than through state, so a drag does not
// re-render the book on every frame. `onSwiped` is called once a swipe has brought
// the neighbour in, to make it the current page; `slide` does the same without a
// finger.
export function usePageSlide(
    stripRef: RefObject<HTMLDivElement | null>,
    canGo: (step: Step) => boolean,
    onSwiped: (step: Step) => void
) {
    const offset = useRef(0);
    const frame = useRef(0);
    const drag = useRef<Drag | null>(null);
    const running = useRef<Slide | null>(null);
    const dragEndedAt = useRef(Number.NEGATIVE_INFINITY);

    useEffect(() => () => cancelAnimationFrame(frame.current), []);

    const width = () => stripRef.current?.clientWidth ?? 0;

    const moveTo = (x: number) => {
        offset.current = x;
        if (stripRef.current) {
            stripRef.current.style.transform = `translateX(${x}px)`;
        }
    };

    // Ends the slide under way at once. The new page is rendered before the
    // strip goes back to its place, so the two swap within one frame.
    const finish = () => {
        const slide = running.current;
        if (slide == null) return;
        running.current = null;
        cancelAnimationFrame(frame.current);
        flushSync(slide.done);
        moveTo(0);
    };

    const animate = (to: number, duration: number, done: () => void) => {
        const slide = { from: offset.current, to, start: performance.now(), duration, done };
        running.current = slide;

        const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        const tick = () => {
            const t = still ? 1 : Math.min(1, (performance.now() - slide.start) / duration);
            // Quick to leave the finger, gentle to land.
            moveTo(slide.from + (to - slide.from) * (1 - (1 - t) ** 3));
            if (t < 1) frame.current = requestAnimationFrame(tick);
            else finish();
        };
        frame.current = requestAnimationFrame(tick);
    };

    const pitch = () => width() + SLIDE_GAP;

    const slide = (step: Step, done: () => void) => {
        if (running.current || drag.current) return;
        animate(-step * pitch(), SLIDE_MS, done);
    };

    const onPointerDown = (event: PointerEvent) => {
        // A mouse turns pages by clicking, and dragging it selects text.
        if (!event.isPrimary || event.pointerType === "mouse") return;
        finish();
        drag.current = {
            id: event.pointerId,
            x0: event.clientX,
            y0: event.clientY,
            axis: null,
            samples: [{ x: event.clientX, t: event.timeStamp }],
        };
    };

    const onPointerMove = (event: PointerEvent) => {
        const current = drag.current;
        if (current == null || event.pointerId !== current.id) return;
        const dx = event.clientX - current.x0;
        const dy = event.clientY - current.y0;

        if (current.axis == null) {
            if (Math.hypot(dx, dy) < DRAG_SLOP) return;
            current.axis = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
            if (current.axis === "x") {
                event.currentTarget.setPointerCapture(event.pointerId);
            }
        }
        if (current.axis !== "x") return;

        current.samples.push({ x: event.clientX, t: event.timeStamp });
        while (
            current.samples.length > 2 &&
            event.timeStamp - current.samples[0].t > VELOCITY_WINDOW_MS
        ) {
            current.samples.shift();
        }
        moveTo(canGo(dx < 0 ? 1 : -1) ? dx : rubberBand(dx, width()));
    };

    const onPointerUp = (event: PointerEvent) => {
        const finished = drag.current;
        if (finished == null || event.pointerId !== finished.id) return;
        drag.current = null;
        if (finished.axis !== "x") return;
        dragEndedAt.current = event.timeStamp;

        const dx = event.clientX - finished.x0;
        const first = finished.samples[0];
        const elapsed = event.timeStamp - first.t;
        const velocity = elapsed > 0 ? (event.clientX - first.x) / elapsed : 0;
        const step: Step = dx < 0 ? 1 : -1;

        if (
            event.type === "pointerup" &&
            canGo(step) &&
            swipeCompletes(dx, velocity, width())
        ) {
            // The rest of the way at about the speed it was going.
            const remaining = 1 - Math.min(1, Math.abs(dx) / pitch());
            const duration = Math.max(MIN_SLIDE_MS, SLIDE_MS * remaining);
            animate(-step * pitch(), duration, () => onSwiped(step));
        } else {
            animate(0, SPRING_MS, () => {});
        }
    };

    // A drag ends in the browser's click on whatever the finger was over, which
    // must not press it.
    const onClickCapture = (event: MouseEvent) => {
        if (event.timeStamp - dragEndedAt.current > CLICK_AFTER_DRAG_MS) return;
        dragEndedAt.current = Number.NEGATIVE_INFINITY;
        event.preventDefault();
        event.stopPropagation();
    };

    return {
        slide,
        finish,
        handlers: {
            onPointerDown,
            onPointerMove,
            onPointerUp,
            onPointerCancel: onPointerUp,
            onClickCapture,
        },
    };
}
