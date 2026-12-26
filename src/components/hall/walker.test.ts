import { describe, expect, test } from "vitest";
import { headingOf, movesOn } from "./walker";

describe("headingOf", () => {
    test("waits until the finger has gone far enough to tell", () => {
        expect(headingOf(3, 2)).toBeNull();
    });

    test("a slanted swipe still walks along the hall, either way", () => {
        expect(headingOf(8, 11)).toBe("along");
        expect(headingOf(-8, -11)).toBe("along");
    });

    test("a mostly upright one scrolls what is under it", () => {
        expect(headingOf(4, 20)).toBe("up-down");
        expect(headingOf(0, -8)).toBe("up-down");
    });
});

describe("movesOn", () => {
    test("a slow swipe takes once it is long enough", () => {
        expect(movesOn(60, 0.05)).toBe(true);
        expect(movesOn(-60, -0.05)).toBe(true);
        expect(movesOn(30, 0.05)).toBe(false);
    });

    test("a quick one takes almost at once", () => {
        expect(movesOn(-20, -0.5)).toBe(true);
        expect(movesOn(5, 0.5)).toBe(false);
    });

    test("one flicked back the other way does not, however long", () => {
        expect(movesOn(200, -0.5)).toBe(false);
    });
});
