import { describe, expect, it } from "vitest";
import { coursePreviewHref } from "./coursePreviewLink";

const lesson = (id: string, status: "public" | "preview") => ({ id, status });

describe("coursePreviewHref", () => {
    it("opens the first preview lesson, in class order then lesson order", () => {
        const href = coursePreviewHref({
            id: "c1",
            courseSections: [
                { lessons: [lesson("a", "public"), lesson("b", "public")] },
                { lessons: [lesson("c", "public"), lesson("d", "preview"), lesson("e", "preview")] },
                { lessons: [lesson("f", "preview")] },
            ],
        });

        expect(href).toBe("/courses/c1/lessons/d");
    });

    it("prefers an earlier class's preview over a later one's", () => {
        const href = coursePreviewHref({
            id: "c1",
            courseSections: [
                { lessons: [lesson("late-in-first", "preview")] },
                { lessons: [lesson("first-in-second", "preview")] },
            ],
        });

        expect(href).toBe("/courses/c1/lessons/late-in-first");
    });

    // No preview means no button, rather than one that opens a course page of
    // locked lessons.
    it("is null when nothing is marked preview", () => {
        expect(
            coursePreviewHref({
                id: "c1",
                courseSections: [{ lessons: [lesson("a", "public")] }, { lessons: [] }],
            })
        ).toBeNull();
        expect(coursePreviewHref({ id: "c1", courseSections: [] })).toBeNull();
    });
});
