import { describe, expect, test } from "vitest";
import { dominantColor, letteringOn } from "./coverColor";

const paint = (...areas: [number, number[]][]) =>
    areas.flatMap(([size, color]) => Array.from({ length: size }, () => color).flat());

const RED = [200, 20, 30, 255];
const BLUE = [20, 40, 160, 255];

describe("dominantColor", () => {
    test("is the colour that covers the most", () => {
        expect(dominantColor(paint([40, RED], [60, BLUE]))).toBe("#1428a0");
    });

    test("does not count what is see-through", () => {
        expect(dominantColor(paint([10, RED], [90, [255, 255, 255, 0]]))).toBe("#c8141e");
        expect(dominantColor(paint([4, [0, 0, 0, 0]]))).toBeNull();
    });

    test("shades of one colour count together", () => {
        // None of the blues covers as much as the red does; between them they do.
        const sky = [150, 158, 166, 174].map((blue): [number, number[]] => [20, [20, 40, blue, 255]]);
        expect(dominantColor(paint([30, RED], ...sky))).toBe("#1428a2");
    });
});

test("the lettering is gilt on dark covers and dark on pale ones", () => {
    expect(letteringOn("#10203a")).toBe("#f7e3b0");
    expect(letteringOn("#f4f0e6")).toBe("#2b180b");
});
