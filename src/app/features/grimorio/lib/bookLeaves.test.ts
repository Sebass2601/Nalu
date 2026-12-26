import { describe, expect, it } from "vitest";
import { buildLeaves, leafIndex, turn } from "./bookLeaves";

describe("buildLeaves", () => {
    it("lays the pages of every entry end to end", () => {
        expect(buildLeaves([2, 1])).toEqual([
            { entry: 0, page: 0 },
            { entry: 0, page: 1 },
            { entry: 1, page: 0 },
        ]);
    });

    it("gives an unmeasured entry one page", () => {
        expect(buildLeaves([0])).toEqual([{ entry: 0, page: 0 }]);
    });
});

describe("leafIndex", () => {
    it("puts the cover before the first page", () => {
        expect(leafIndex(buildLeaves([2]), null)).toBe(-1);
    });

    it("stays in the same entry when a resize leaves it fewer pages", () => {
        expect(leafIndex(buildLeaves([1, 2, 1]), { entry: 1, page: 4 })).toBe(2);
    });
});

describe("turn", () => {
    const leaves = buildLeaves([1, 2]);

    it("opens the closed book on its first page", () => {
        expect(turn(leaves, null, 1)).toEqual({ entry: 0, page: 0 });
    });

    it("crosses from one entry to the next and back", () => {
        expect(turn(leaves, { entry: 0, page: 0 }, 1)).toEqual({ entry: 1, page: 0 });
        expect(turn(leaves, { entry: 1, page: 0 }, -1)).toEqual({ entry: 0, page: 0 });
    });

    it("closes the book past either end", () => {
        expect(turn(leaves, { entry: 1, page: 1 }, 1)).toBeNull();
        expect(turn(leaves, { entry: 0, page: 0 }, -1)).toBeNull();
    });
});
