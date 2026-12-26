import { describe, expect, test } from "vitest";
import { settle, shadowWidth, turnBy } from "./turn";

const facing = { x: 0, y: 0 };
const flat = [facing, { x: 0, y: 180 }];

describe("turnBy", () => {
    test("follows the finger from where it took hold", () => {
        expect(turnBy({ x: 5, y: 180 }, 40, -10)).toEqual({ x: 10, y: 200 });
    });

    test("goes all the way round sideways, but leans only so far", () => {
        const { x, y } = turnBy(facing, 720, 900);
        expect(y).toBe(360);
        expect(x).toBe(-35);
    });
});

describe("settle", () => {
    test("a small turn goes back to the face", () => {
        expect(settle({ x: 20, y: 60 }, 0, flat)).toEqual(facing);
    });

    test("past the edge it goes on to the back", () => {
        expect(settle({ x: 0, y: 110 }, 0, flat).y).toBe(180);
        expect(Math.abs(settle({ x: 0, y: -110 }, 0, flat).y)).toBe(180);
    });

    test("a flick carries it over", () => {
        expect(settle({ x: 0, y: 40 }, 1, flat).y).toBe(180);
        expect(settle({ x: 0, y: 140 }, -1, flat).y).toBe(0);
    });

    test("keeps the turns it has already made", () => {
        const rests = [{ x: -6, y: 28 }, { x: -6, y: 152 }];
        expect(settle({ x: 9, y: 400 }, 0, rests)).toEqual({ x: -6, y: 388 });
        expect(settle({ x: 9, y: -190 }, 0, rests)).toEqual({ x: -6, y: -208 });
    });
});

test("the shadow narrows as it turns edge-on, without vanishing", () => {
    expect(shadowWidth(0)).toBe(1);
    expect(shadowWidth(180)).toBeCloseTo(1);
    expect(shadowWidth(90)).toBe(0.12);
});
