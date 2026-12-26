import { beforeEach, describe, expect, test, vi } from "vitest";

const { getCurrentUser, entries, images } = vi.hoisted(() => ({
    getCurrentUser: vi.fn(),
    entries: {
        insertGrimorioEntry: vi.fn(),
        updateGrimorioEntry: vi.fn(),
        updateGrimorioOrders: vi.fn(),
        deleteGrimorioEntry: vi.fn(),
    },
    images: {
        insertGrimorioImages: vi.fn(),
        updateGrimorioImageOrders: vi.fn(),
        updateGrimorioImageCaption: vi.fn(),
        deleteGrimorioImage: vi.fn(),
    },
}));

vi.mock("@/app/features/users/actions/currentUser", () => ({ getCurrentUser }));
vi.mock("../db/grimorio", () => entries);
vi.mock("../db/grimorioImages", () => images);

import {
    createGrimorioEntry,
    deleteGrimorioEntry,
    updateGrimorioEntry,
    updateGrimorioOrders,
} from "./grimorio";
import {
    addGrimorioImages,
    deleteGrimorioImage,
    updateGrimorioImageCaption,
    updateGrimorioImageOrders,
} from "./grimorioImages";

const entry = { name: "La luna", status: "public", content: "" } as const;
const image = { url: "https://example.com/a.png", width: 800, height: 600 };

// Server actions are public endpoints, so each one has to refuse on its own.
const writes: [string, () => Promise<{ error: boolean }>][] = [
    ["create", () => createGrimorioEntry(entry)],
    ["update", () => updateGrimorioEntry("id", entry)],
    ["reorder", () => updateGrimorioOrders(["id"])],
    ["delete", () => deleteGrimorioEntry("id")],
    ["add images", () => addGrimorioImages("id", [image])],
    ["reorder images", () => updateGrimorioImageOrders(["id"])],
    ["caption", () => updateGrimorioImageCaption("id", "Pie")],
    ["delete image", () => deleteGrimorioImage("id")],
];

describe("Grimorio actions", () => {
    beforeEach(() => vi.clearAllMocks());

    test.each(writes)("a non-admin cannot %s", async (_, write) => {
        getCurrentUser.mockResolvedValue({ role: "user" });

        expect((await write()).error).toBe(true);
        for (const query of Object.values({ ...entries, ...images })) {
            expect(query).not.toHaveBeenCalled();
        }
    });

    test("an admin's empty text is stored as nothing written", async () => {
        getCurrentUser.mockResolvedValue({ role: "admin" });

        expect((await updateGrimorioEntry("id", entry)).error).toBe(false);
        expect(entries.updateGrimorioEntry).toHaveBeenCalledWith("id", {
            ...entry,
            content: null,
        });
    });

    test("images keep the size they were uploaded with", async () => {
        getCurrentUser.mockResolvedValue({ role: "admin" });

        expect((await addGrimorioImages("id", [image])).error).toBe(false);
        expect(images.insertGrimorioImages).toHaveBeenCalledWith("id", [image]);
    });
});
