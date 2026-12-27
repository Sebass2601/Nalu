import { describe, expect, test } from "vitest";
import {
    afterVideoEnds,
    arrival,
    coverPoint,
    neighbor,
    orderFrom,
    rememberedIndex,
    revealAmount,
    rubberBand,
    stepFor,
    swipeCompletes,
    type Phase,
} from "./scrollVideoTimeline";

// The rules behind `ScrollVideo`: where a swipe or an arrow leads, what the end of
// a video leads to, and when a swipe counts. A mistake here shows up as a skipped
// room or a swipe that will not take rather than as an error, so it is pinned here.

const still = (index: number): Phase => ({ kind: "still", index });
const playing = (index: number): Phase => ({ kind: "playing", index });

describe("neighbor, eight videos", () => {
    test("next is the one after, and the last leads back to the castle", () => {
        expect(neighbor(3, "next", 8)).toBe(4);
        expect(neighbor(7, "next", 8)).toBe(0);
    });

    test("previous is the one before, and there is nothing before the castle", () => {
        expect(neighbor(4, "previous", 8)).toBe(3);
        expect(neighbor(1, "previous", 8)).toBe(0);
        expect(neighbor(0, "previous", 8)).toBeNull();
    });
});

describe("arrival", () => {
    test("a room plays from its start; the castle stands still", () => {
        expect(arrival(5)).toEqual(playing(5));
        expect(arrival(0)).toEqual(still(0));
    });
});

describe("rememberedIndex", () => {
    test("opens on the video noted down", () => {
        expect(rememberedIndex("5", 8)).toBe(5);
        expect(rememberedIndex("0", 8)).toBe(0);
    });

    test("opens on the castle when there is no note, or it makes no sense", () => {
        for (const stored of [null, "", " ", "8", "-1", "2.5", "NaN", "tres"]) {
            expect(rememberedIndex(stored, 8)).toBe(0);
        }
    });
});

describe("orderFrom", () => {
    test("starts at the video on screen and goes round", () => {
        expect(orderFrom(0, 4)).toEqual([0, 1, 2, 3]);
        expect(orderFrom(6, 8)).toEqual([6, 7, 0, 1, 2, 3, 4, 5]);
        expect(orderFrom(0, 0)).toEqual([]);
    });
});

describe("stepFor", () => {
    test("forward from the castle standing still plays the approach, in place", () => {
        expect(stepFor(still(0), "next", 8)).toEqual({ kind: "phase", phase: playing(0) });
    });

    test("forward while the approach plays slides on to the first room", () => {
        expect(stepFor(playing(0), "next", 8)).toEqual({ kind: "slide", to: 1 });
    });

    test("back from the castle goes nowhere", () => {
        expect(stepFor(still(0), "previous", 8)).toEqual({ kind: "none" });
        expect(stepFor(playing(0), "previous", 8)).toEqual({ kind: "none" });
    });

    test("rooms slide either way, playing or finished", () => {
        expect(stepFor(still(3), "next", 8)).toEqual({ kind: "slide", to: 4 });
        expect(stepFor(playing(3), "previous", 8)).toEqual({ kind: "slide", to: 2 });
        expect(stepFor(still(1), "previous", 8)).toEqual({ kind: "slide", to: 0 });
    });

    test("forward from the last room slides back to the castle", () => {
        expect(stepFor(still(7), "next", 8)).toEqual({ kind: "slide", to: 0 });
    });
});

describe("afterVideoEnds", () => {
    test("the approach carries on into the first room by itself", () => {
        expect(afterVideoEnds(playing(0), 8)).toEqual({ kind: "slide", to: 1 });
    });

    test("a room stays on its last frame", () => {
        expect(afterVideoEnds(playing(1), 8)).toEqual({ kind: "phase", phase: still(1) });
        expect(afterVideoEnds(playing(7), 8)).toEqual({ kind: "phase", phase: still(7) });
    });

    test("anything not playing is left alone, and a lone video simply stops", () => {
        expect(afterVideoEnds(still(4), 8)).toEqual({ kind: "none" });
        expect(afterVideoEnds(playing(0), 1)).toEqual({ kind: "phase", phase: still(0) });
    });
});

describe("swipeCompletes", () => {
    const width = 390;

    test("a drag past a quarter of the screen takes, a short one does not", () => {
        expect(swipeCompletes(-120, 0, width)).toBe(true);
        expect(swipeCompletes(110, 0, width)).toBe(true);
        expect(swipeCompletes(-60, 0, width)).toBe(false);
    });

    test("a quick flick takes even if short", () => {
        expect(swipeCompletes(-40, -0.8, width)).toBe(true);
    });

    test("a flick back toward the start cancels a long drag", () => {
        expect(swipeCompletes(-150, 0.8, width)).toBe(false);
    });

    test("a twitch is not a flick", () => {
        expect(swipeCompletes(-6, -1.2, width)).toBe(false);
    });
});

describe("rubberBand", () => {
    test("gives way less and less, and never past a fraction of the screen", () => {
        const width = 390;
        expect(Math.abs(rubberBand(-100, width))).toBeLessThan(100);
        expect(Math.abs(rubberBand(-300, width))).toBeGreaterThan(Math.abs(rubberBand(-100, width)));
        expect(Math.abs(rubberBand(-5000, width))).toBeLessThan(width * 0.3);
        expect(Math.sign(rubberBand(80, width))).toBe(1);
        expect(rubberBand(0, width)).toBe(0);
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

    test("a reveal point of 0 means fully there from the first frame", () => {
        expect(revealAmount(0, 0, 0.1)).toBe(1);
        expect(revealAmount(0.5, 0, 0.1)).toBe(1);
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
