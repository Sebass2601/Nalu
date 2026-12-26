import { UserRole } from "@/drizzle/schema";

// One question for every write: only admins add, change or remove a book.
export function canManageBiblioteca(user: { role: UserRole | undefined }) {
    return user.role === "admin";
}
