import type { GaleriaStatus } from "@/drizzle/schema";

// Display-only Spanish labels for the DB status enum.
export const galeriaStatusLabels: Record<GaleriaStatus, string> = {
    public: "Público",
    private: "Privado",
};
