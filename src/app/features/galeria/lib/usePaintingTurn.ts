"use client";

import { useEffect, useRef, type PointerEvent, type RefObject } from "react";
import { settle, shadowWidth, turnBy, type Angles } from "./paintingTurn";

const SETTLE_MS = 800;
// The stretch of a drag (ms) its speed at release is measured over.
const VELOCITY_WINDOW_MS = 100;

type Hold = {
    id: number;
    x0: number;
    y0: number;
    from: Angles;
    samples: { x: number; t: number }[];
};

// Turns a painting under a finger or a mouse, and lets it swing flat again when
// released. The angles go to `stageRef` as CSS variables, so a drag never
// re-renders anything.
export function usePaintingTurn(
    stageRef: RefObject<HTMLElement | null>,
    // Whether the visitor is standing at it. Walking away turns it back to face
    // the room.
    isCurrent: boolean,
    onTurned: () => void
) {
    const angles = useRef<Angles>({ x: 0, y: 0 });
    const hold = useRef<Hold | null>(null);
    const frame = useRef(0);

    const turnTo = (next: Angles) => {
        angles.current = next;
        const style = stageRef.current?.style;
        style?.setProperty("--turn-x", `${next.x}deg`);
        style?.setProperty("--turn-y", `${next.y}deg`);
        style?.setProperty("--shadow", String(shadowWidth(next.y)));
        // Off the canvas when flat, across it by the time it is 45 degrees round.
        style?.setProperty("--sheen", `${(next.y % 180) - 35}%`);
    };

    useEffect(() => {
        if (!isCurrent) turnTo({ x: 0, y: 0 });
        return () => cancelAnimationFrame(frame.current);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isCurrent]);

    const swingTo = (to: Angles) => {
        const from = angles.current;
        const start = performance.now();
        const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

        const tick = () => {
            const t = still ? 1 : Math.min(1, (performance.now() - start) / SETTLE_MS);
            const eased = 1 - (1 - t) ** 3;
            turnTo({
                x: from.x + (to.x - from.x) * eased,
                y: from.y + (to.y - from.y) * eased,
            });
            if (t < 1) frame.current = requestAnimationFrame(tick);
        };
        frame.current = requestAnimationFrame(tick);
    };

    const onPointerDown = (event: PointerEvent<HTMLElement>) => {
        if (!event.isPrimary || event.button !== 0) return;
        cancelAnimationFrame(frame.current);
        event.currentTarget.setPointerCapture(event.pointerId);
        stageRef.current?.setAttribute("data-held", "");
        hold.current = {
            id: event.pointerId,
            x0: event.clientX,
            y0: event.clientY,
            from: angles.current,
            samples: [{ x: event.clientX, t: event.timeStamp }],
        };
    };

    const onPointerMove = (event: PointerEvent) => {
        const current = hold.current;
        if (current == null || event.pointerId !== current.id) return;

        current.samples.push({ x: event.clientX, t: event.timeStamp });
        while (
            current.samples.length > 2 &&
            event.timeStamp - current.samples[0].t > VELOCITY_WINDOW_MS
        ) {
            current.samples.shift();
        }
        turnTo(
            turnBy(
                current.from,
                event.clientX - current.x0,
                event.clientY - current.y0
            )
        );
    };

    const onPointerUp = (event: PointerEvent) => {
        const released = hold.current;
        if (released == null || event.pointerId !== released.id) return;
        hold.current = null;
        stageRef.current?.removeAttribute("data-held");

        const first = released.samples[0];
        const elapsed = event.timeStamp - first.t;
        const velocity = elapsed > 0 ? (event.clientX - first.x) / elapsed : 0;
        if (released.samples.length > 1) onTurned();
        swingTo(settle(angles.current, velocity));
    };

    return {
        onPointerDown,
        onPointerMove,
        onPointerUp,
        onPointerCancel: onPointerUp,
    };
}
