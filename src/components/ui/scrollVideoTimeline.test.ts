import { describe, expect, test } from "vitest";
import { coverPoint, loopLayers, revealAmount, revealPosition, scrollProgress, videoStart } from "./scrollVideoTimeline";

// The sums behind `ScrollVideo`: where the page is in its scroll, and what each
// stacked video should be doing there. A mistake here shows up as a jump or a
// flash at one point in the scroll rather than as an error, so it is pinned here.

describe("scrollProgress", () => {
    test("is 0 while the section's top is still at the top of the screen", () => {
        expect(scrollProgress(0, 3000, 800)).toBe(0);
    });

    test("is 1 once the section's bottom reaches the bottom of the screen", () => {
        expect(scrollProgress(-2200, 3000, 800)).toBe(1);
    });

    test("is proportional in between", () => {
        expect(scrollProgress(-1100, 3000, 800)).toBeCloseTo(0.5);
    });

    test("clamps before and after the section", () => {
        expect(scrollProgress(400, 3000, 800)).toBe(0);
        expect(scrollProgress(-5000, 3000, 800)).toBe(1);
    });

    test("a section no taller than the screen has nothing to scroll", () => {
        expect(scrollProgress(-10, 800, 800)).toBe(0);
    });
});

describe("loopLayers, three videos", () => {
    // Each video gets 1 unit and each transition 0.5, so one lap is 4.5 units long;
    // `at(u)` turns a distance along the lap into a position.
    const opts = { transition: 0.5, maxBlur: 20 };
    const at = (units: number) => units / 4.5;

    test("at the start only the first video shows, sharp, on its first frame", () => {
        const { layers, dip } = loopLayers(0, 3, opts);
        expect(layers[0]).toEqual({ playhead: 0, opacity: 1, blur: 0, visible: true, presence: 1, standby: false });
        expect(layers[1]).toMatchObject({ visible: false, standby: true, playhead: 0 });
        expect(dip).toBe(0);
    });

    // Scrolling back from the start goes round into the last video, which is
    // therefore kept parked on its final frame.
    test("the previous video waits on its last frame, the next on its first", () => {
        const { layers } = loopLayers(at(0.5), 3, opts);
        expect(layers[2]).toMatchObject({ visible: false, standby: true, playhead: 1 });
        expect(layers[1]).toMatchObject({ visible: false, standby: true, playhead: 0 });
    });

    test("halfway through its own stretch a video is halfway through", () => {
        const { layers } = loopLayers(at(0.5), 3, opts);
        expect(layers[0].playhead).toBeCloseTo(0.5);
        expect(layers[0].blur).toBe(0);
    });

    test("early in a transition the outgoing video fades and blurs on its last frame", () => {
        const { layers, dip } = loopLayers(at(1.1), 3, opts);
        expect(layers[0]).toMatchObject({ playhead: 1, visible: true });
        expect(layers[0].opacity).toBeCloseTo(0.5);
        expect(layers[0].blur).toBeCloseTo(10);
        expect(layers[1].visible).toBe(false);
        expect(dip).toBeCloseTo(0.5);
    });

    test("in the middle of a transition the screen is solid blue", () => {
        const { layers, dip } = loopLayers(at(1.25), 3, opts);
        expect(layers.every(layer => !layer.visible)).toBe(true);
        expect(dip).toBe(1);
    });

    test("late in a transition the incoming video sharpens on its first frame", () => {
        const { layers } = loopLayers(at(1.45), 3, opts);
        expect(layers[0].visible).toBe(false);
        expect(layers[1]).toMatchObject({ playhead: 0, visible: true });
        expect(layers[1].opacity).toBeCloseTo(0.84375);
    });

    test("the screen only darkens then only clears through a transition", () => {
        let last = 0;
        for (let u = 1; u <= 1.25; u += 0.01) {
            const { dip } = loopLayers(at(u), 3, opts);
            expect(dip).toBeGreaterThanOrEqual(last - 1e-9);
            last = dip;
        }
        for (let u = 1.25; u < 1.5; u += 0.01) {
            const { dip } = loopLayers(at(u), 3, opts);
            expect(dip).toBeLessThanOrEqual(last + 1e-9);
            last = dip;
        }
    });

    test("the last transition leads back into the first video", () => {
        const { layers } = loopLayers(at(4.45), 3, opts);
        expect(layers[2].visible).toBe(false);
        expect(layers[0]).toMatchObject({ playhead: 0, visible: true });
    });

    // The page jumps from the end of its scroll back to the top; that only goes
    // unseen if both ends are the same picture.
    test("positions wrap, so the end of a lap is the start of the next", () => {
        expect(loopLayers(1, 3, opts)).toEqual(loopLayers(0, 3, opts));
        expect(loopLayers(-0.01, 3, opts)).toEqual(loopLayers(0.99, 3, opts));
    });
});

describe("loopLayers, edge cases", () => {
    test("with no transition the videos follow straight on", () => {
        const { layers, dip } = loopLayers(0.5, 2, { transition: 0, maxBlur: 20 });
        expect(layers[1]).toMatchObject({ playhead: 0, opacity: 1, visible: true });
        expect(layers[0].visible).toBe(false);
        expect(dip).toBe(0);
    });

    test("a single video fades out and back into itself", () => {
        const opts = { transition: 0.5, maxBlur: 20 };
        expect(loopLayers(1.1 / 1.5, 1, opts).layers[0]).toMatchObject({ playhead: 1, visible: true });
        expect(loopLayers(1.45 / 1.5, 1, opts).layers[0]).toMatchObject({ playhead: 0, visible: true });
    });

    test("no videos, nothing to show", () => {
        expect(loopLayers(0.3, 0, { transition: 0.5, maxBlur: 20 })).toEqual({ layers: [], dip: 0 });
    });
});

describe("presence", () => {
    // How fully a video is "the one on screen": its overlays are scaled by it.
    test("follows the fade, and is unaffected by blur being switched off", () => {
        const { layers } = loopLayers(1.1 / 4.5, 3, { transition: 0.5, maxBlur: 0 });
        expect(layers[0].presence).toBeCloseTo(0.5);
        expect(layers[0].blur).toBe(0);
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

// Where a video first needs to be on screen, and where it starts: what lets the
// page hold a video that has not arrived yet, and then open it on its first frame.
describe("revealPosition and videoStart", () => {
    const options = { transition: 0.3, maxBlur: 24 };
    const count = 8;

    test("a video is hidden just before its reveal position and showing just after", () => {
        for (let index = 1; index < count; index++) {
            const at = revealPosition(index, count, options.transition);
            expect(loopLayers(at - 1e-6, count, options).layers[index].visible).toBe(false);
            expect(loopLayers(at + 1e-6, count, options).layers[index].visible).toBe(true);
        }
    });

    test("it is revealed inside the transition before it, after the previous video ends", () => {
        const at = revealPosition(4, count, options.transition);
        expect(at).toBeGreaterThan(videoStart(3, count) + 1 / (count * 1.3));
        expect(at).toBeLessThan(videoStart(4, count));
    });

    test("its start is its first frame, fully on screen", () => {
        const layer = loopLayers(videoStart(5, count), count, options).layers[5];
        expect(layer).toMatchObject({ playhead: 0, opacity: 1, visible: true });
    });

    test("with no transition, a video is revealed where it starts", () => {
        expect(revealPosition(3, count, 0)).toBeCloseTo(videoStart(3, count));
    });

    test("the first video is needed from the very top", () => {
        expect(revealPosition(0, count, options.transition)).toBe(0);
    });
});
