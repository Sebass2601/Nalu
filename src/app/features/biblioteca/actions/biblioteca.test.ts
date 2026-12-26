import { beforeEach, describe, expect, test, vi } from "vitest";

const { getCurrentUser, redirect, queries } = vi.hoisted(() => ({
    getCurrentUser: vi.fn(),
    redirect: vi.fn(),
    queries: {
        insertLibro: vi.fn(),
        updateLibro: vi.fn(),
        deleteLibro: vi.fn(),
    },
}));

vi.mock("@/app/features/users/actions/currentUser", () => ({ getCurrentUser }));
vi.mock("next/navigation", () => ({ redirect }));
vi.mock("../db/biblioteca", () => queries);

import { createLibro, deleteLibro, updateLibro } from "./biblioteca";

const { image, ...fields } = {
    title: "Momo",
    author: "Michael Ende",
    description: "Una niña que sabe escuchar.",
    amazonUrl: "https://www.amazon.es/dp/8420482765",
    status: "public",
    color: "#1a2b3c",
    image: { url: "https://example.com/a.png", width: 800, height: 1200 },
} as const;
const libro = { ...fields, image };
const row = { ...fields, imageUrl: image.url, width: 800, height: 1200 };

// Server actions are public endpoints, so each one has to refuse on its own.
const writes: [string, () => Promise<{ error: boolean } | undefined>][] = [
    ["create", () => createLibro(libro)],
    ["update", () => updateLibro("id", libro)],
    ["delete", () => deleteLibro("id")],
];

describe("Biblioteca actions", () => {
    beforeEach(() => vi.clearAllMocks());

    test.each(writes)("a non-admin cannot %s", async (_, write) => {
        getCurrentUser.mockResolvedValue({ role: "user" });

        expect((await write())?.error).toBe(true);
        for (const query of Object.values(queries)) {
            expect(query).not.toHaveBeenCalled();
        }
    });

    test("an admin's book is stored with its cover's size and colour", async () => {
        getCurrentUser.mockResolvedValue({ role: "admin" });

        await createLibro({ ...libro, color: "#1A2B3C" });
        expect(queries.insertLibro).toHaveBeenCalledWith(row);
        expect(redirect).toHaveBeenCalledWith("/admin/biblioteca");

        expect((await updateLibro("id", libro)).error).toBe(false);
        expect(queries.updateLibro).toHaveBeenCalledWith("id", row);
    });

    test("the link to Amazon can be left out", async () => {
        getCurrentUser.mockResolvedValue({ role: "admin" });

        await updateLibro("id", { ...libro, amazonUrl: " " });
        expect(queries.updateLibro).toHaveBeenCalledWith("id", { ...row, amazonUrl: null });
    });

    test.each([
        ["title", { title: " " }],
        ["author", { author: "" }],
        ["review", { description: "" }],
        ["cover", { image: { url: "", width: 0, height: 0 } }],
        ["link", { amazonUrl: "https://example.com/dp/1" }],
        // It ends up inside a style attribute.
        ["colour", { color: "red; background: url(x)" }],
    ])("a book without a valid %s is refused", async (_, wrong) => {
        getCurrentUser.mockResolvedValue({ role: "admin" });

        expect((await updateLibro("id", { ...libro, ...wrong })).error).toBe(true);
        expect(queries.updateLibro).not.toHaveBeenCalled();
    });
});
