import type { BibliotecaStatus } from "@/drizzle/schema";

// Display-only Spanish labels for the DB status enum.
export const bibliotecaStatusLabels: Record<BibliotecaStatus, string> = {
    public: "Público",
    private: "Privado",
};
