import { UserRole } from "@/drizzle/schema";

// One question for every write: only admins hang, change or take down a painting.
export function canManageGaleria(user: { role: UserRole | undefined }) {
    return user.role === "admin";
}
