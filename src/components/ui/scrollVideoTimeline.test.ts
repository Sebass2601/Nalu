import { describe, expect, test } from "vitest";
import {
    afterTransition,
    afterVideoEnds,
    afterTap,
    coverPoint,
    dissolve,
    HOLD_POINT,
    revealAmount,
    type Phase,
} from "./scrollVideoTimeline";

// The rules behind `ScrollVideo`: what a tap or the end of a video leads to, and
// how one video gives way to the next. A mistake here shows up as a skipped room or
// a flash rather than as an error, so it is pinned here.

const still = (index: number): Phase => ({ kind: "still", index });
const playing = (index: number): Phase => ({ kind: "playing", index });

describe("afterTap, eight videos", () => {
    test("the castle, standing still, starts playing where it is", () => {
        expect(afterTap(still(0), 8)).toEqual(playing(0));
    });

    test("a room that has finished moves on to the next, which will play", () => {
        expect(afterTap(still(3), 8)).toEqual({ kind: "transition", from: 3, to: 4, then: "play" });
    });

    test("a room still playing moves on too, without waiting for its end", () => {
        expect(afterTap(playing(2), 8)).toEqual({ kind: "transition", from: 2, to: 3, then: "play" });
    });

    test("the castle playing moves on to the first room", () => {
        expect(afterTap(playing(0), 8)).toEqual({ kind: "transition", from: 0, to: 1, then: "play" });
    });

    test("the last room leads back to the castle, which stands still", () => {
        expect(afterTap(still(7), 8)).toEqual({ kind: "transition", from: 7, to: 0, then: "still" });
        expect(afterTap(playing(7), 8)).toEqual({ kind: "transition", from: 7, to: 0, then: "still" });
    });

    test("a tap during a transition changes nothing", () => {
        const moving: Phase = { kind: "transition", from: 1, to: 2, then: "play" };
        expect(afterTap(moving, 8)).toBe(moving);
    });
});

describe("afterVideoEnds", () => {
    test("the castle carries on into the first room by itself", () => {
        expect(afterVideoEnds(playing(0), 8)).toEqual({ kind: "transition", from: 0, to: 1, then: "play" });
    });

    test("a room stays on its last frame until the next tap", () => {
        expect(afterVideoEnds(playing(1), 8)).toEqual(still(1));
        expect(afterVideoEnds(playing(7), 8)).toEqual(still(7));
    });

    test("anything not playing is left as it is", () => {
        expect(afterVideoEnds(still(4), 8)).toEqual(still(4));
    });

    test("a lone video simply stops", () => {
        expect(afterVideoEnds(playing(0), 1)).toEqual(still(0));
    });
});

describe("afterTransition", () => {
    test("arrives playing or standing still, as the transition was told", () => {
        expect(afterTransition({ kind: "transition", from: 2, to: 3, then: "play" })).toEqual(playing(3));
        expect(afterTransition({ kind: "transition", from: 7, to: 0, then: "still" })).toEqual(still(0));
    });
});

describe("dissolve", () => {
    test("starts on the outgoing video and ends on the incoming one", () => {
        expect(dissolve(0)).toEqual({ out: 1, into: 0, dip: 0 });
        expect(dissolve(1)).toEqual({ out: 0, into: 1, dip: 0 });
    });

    test("is solid blue at the hold point, with neither video showing", () => {
        expect(dissolve(HOLD_POINT)).toEqual({ out: 0, into: 0, dip: 1 });
    });

    test("only fades out, then only fades in", () => {
        let last = dissolve(0);
        for (let t = 0.05; t <= 1.0001; t += 0.05) {
            const now = dissolve(t);
            expect(now.out).toBeLessThanOrEqual(last.out);
            expect(now.into).toBeGreaterThanOrEqual(last.into);
            expect(Math.min(now.out, now.into)).toBe(0);
            last = now;
        }
    });

    test("clamps outside 0 to 1", () => {
        expect(dissolve(-1)).toEqual(dissolve(0));
        expect(dissolve(2)).toEqual(dissolve(1));
    });
});

describe("revealAmount", () => {
    test("is 0 before the reveal point and 1 once past it plus the span", () => {
        expect(revealAmount(0.2, 0.25, 0.1)).toBe(0);
        expect(revealAmount(0.25, 0.25, 0.1)).toBe(0);
        expect(revealAmount(0.35, 0.25, 0.1)).toBe(1);
        expect(revealAmount(1, 0.25, 0.1)).toBe(1);
    });

    test("eases through the span", () => {
        expect(revealAmount(0.3, 0.25, 0.1)).toBeCloseTo(0.5);
    });
});

describe("coverPoint", () => {
    const frame = { width: 720, height: 1280 };

    test("the centre of the frame is the centre of the screen", () => {
        expect(coverPoint({ x: 0.5, y: 0.5 }, frame, { width: 390, height: 844 })).toEqual({ left: 195, top: 422 });
    });

    // A narrower screen than the video: scaled to fill the height, sides cropped.
    test("on a narrow screen the sides are cropped and heights map directly", () => {
        const { left, top } = coverPoint({ x: 0, y: 0.25 }, frame, { width: 390, height: 844 });
        expect(top).toBeCloseTo(211);
        // 720 scaled to 844/1280 is 474.75 wide, overhanging 42.375 each side.
        expect(left).toBeCloseTo(-42.375);
    });

    // A wider screen than the video: scaled to fill the width, top and bottom cropped.
    test("on a wide screen the top and bottom are cropped", () => {
        const { left, top } = coverPoint({ x: 1, y: 0.5 }, frame, { width: 1440, height: 900 });
        expect(left).toBeCloseTo(1440);
        expect(top).toBeCloseTo(450);
        expect(coverPoint({ x: 0.5, y: 0 }, frame, { width: 1440, height: 900 }).top).toBeCloseTo(-830);
    });
});
