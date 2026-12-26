import { UserRole } from "@/drizzle/schema";

// One question for every write: the book is the school's, and only admins edit it.
export function canManageGrimorio(user: { role: UserRole | undefined }) {
    return user.role === "admin";
}
