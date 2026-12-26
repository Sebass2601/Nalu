import type { GrimorioStatus } from "@/drizzle/schema";

// Display-only Spanish labels for the DB status enum.
export const grimorioStatusLabels: Record<GrimorioStatus, string> = {
    public: "Público",
    private: "Privado",
};
