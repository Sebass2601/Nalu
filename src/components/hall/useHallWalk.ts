"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { nearestStop, startWalker, type Walker } from "./walker";

export type HallWalk = {
    scrollerRef: RefObject<HTMLDivElement | null>;
    /** The stop the visitor is standing at, counting from 0. */
    at: number;
    goTo: (index: number) => void;
    onScroll: () => void;
};

// Where the visitor is along a `Hall`, and how they are taken somewhere else in it.
export function useHallWalk(): HallWalk {
    const scrollerRef = useRef<HTMLDivElement>(null);
    const walker = useRef<Walker | null>(null);
    const [at, setAt] = useState(0);

    useEffect(() => {
        if (scrollerRef.current == null) return;
        const started = startWalker(scrollerRef.current);
        walker.current = started;
        return () => started.stop();
    }, []);

    return {
        scrollerRef,
        at,
        goTo: index => walker.current?.goTo(index),
        onScroll: () => {
            if (scrollerRef.current != null) setAt(nearestStop(scrollerRef.current));
        },
    };
}
