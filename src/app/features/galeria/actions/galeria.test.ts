import { beforeEach, describe, expect, test, vi } from "vitest";

const { getCurrentUser, redirect, queries } = vi.hoisted(() => ({
    getCurrentUser: vi.fn(),
    redirect: vi.fn(),
    queries: {
        insertCuadro: vi.fn(),
        updateCuadro: vi.fn(),
        updateCuadroOrders: vi.fn(),
        deleteCuadro: vi.fn(),
    },
}));

vi.mock("@/app/features/users/actions/currentUser", () => ({ getCurrentUser }));
vi.mock("next/navigation", () => ({ redirect }));
vi.mock("../db/galeria", () => queries);

import {
    createCuadro,
    deleteCuadro,
    updateCuadro,
    updateCuadroOrders,
} from "./galeria";

const cuadro = {
    title: "La máscara",
    owner: "Nalu",
    description: "",
    status: "public",
    image: { url: "https://example.com/a.png", width: 800, height: 1000 },
} as const;

const row = {
    title: "La máscara",
    owner: "Nalu",
    description: null,
    status: "public",
    imageUrl: "https://example.com/a.png",
    width: 800,
    height: 1000,
};

// Server actions are public endpoints, so each one has to refuse on its own.
const writes: [string, () => Promise<{ error: boolean } | undefined>][] = [
    ["create", () => createCuadro(cuadro)],
    ["update", () => updateCuadro("id", cuadro)],
    ["reorder", () => updateCuadroOrders(["id"])],
    ["delete", () => deleteCuadro("id")],
];

describe("Galería actions", () => {
    beforeEach(() => vi.clearAllMocks());

    test.each(writes)("a non-admin cannot %s", async (_, write) => {
        getCurrentUser.mockResolvedValue({ role: "user" });

        expect((await write())?.error).toBe(true);
        for (const query of Object.values(queries)) {
            expect(query).not.toHaveBeenCalled();
        }
    });

    test("an admin's painting is stored with its picture's size", async () => {
        getCurrentUser.mockResolvedValue({ role: "admin" });

        await createCuadro(cuadro);
        expect(queries.insertCuadro).toHaveBeenCalledWith(row);
        expect(redirect).toHaveBeenCalledWith("/admin/galeria");

        expect((await updateCuadro("id", cuadro)).error).toBe(false);
        expect(queries.updateCuadro).toHaveBeenCalledWith("id", row);
    });

    test.each([
        ["title", { title: " " }],
        ["owner", { owner: "" }],
        ["picture", { image: { url: "", width: 0, height: 0 } }],
    ])("a painting without its %s is refused", async (_, missing) => {
        getCurrentUser.mockResolvedValue({ role: "admin" });

        expect((await updateCuadro("id", { ...cuadro, ...missing })).error).toBe(true);
        expect(queries.updateCuadro).not.toHaveBeenCalled();
    });
});
