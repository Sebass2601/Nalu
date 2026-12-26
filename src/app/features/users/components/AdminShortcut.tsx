import Link from "next/link";
import { getCurrentUser } from "@/app/features/users/actions/currentUser";

// The way into the admin panel, for admins only: a fixed disc stacked directly
// above the contact mark, in the same navy-and-gold chrome, so the navbar keeps
// its whole width for the three doorways every visitor uses.
//
// Its offsets are the contact mark's plus that mark's size plus a 12px gap:
// `1rem + 3.5rem + 0.75rem` on a phone, `1.5rem + 4rem + 0.75rem` from `sm` up.
// Change one and the other must follow.
//
// The user read is React-cached, so asking again here after the navbar has
// asked costs nothing.
export async function AdminShortcut() {
    const { user } = await getCurrentUser();
    if (user?.role !== "admin") return null;

    return (
        <Link
            href="/admin"
            aria-label="Panel de administración"
            title="Panel de administración"
            className="fixed right-4 bottom-[calc(5.25rem+env(safe-area-inset-bottom))] z-40 flex size-14 items-center justify-center rounded-full border border-gold/50 bg-[#0a1628]/95 text-gold shadow-lg shadow-black/40 backdrop-blur-md transition-all duration-200 hover:border-gold hover:bg-[#0a1628] hover:text-gold-bright focus-visible:ring-2 focus-visible:ring-gold/60 focus-visible:outline-none active:translate-y-px sm:right-6 sm:bottom-[calc(6.25rem+env(safe-area-inset-bottom))] sm:size-16"
        >
            {/* A shield with a figure in it: the mark the admin doorway carried
                when it sat in the navbar. */}
            <svg
                className="size-7 sm:size-8"
                aria-hidden="true"
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
            >
                <path
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M12 3l7 3v5c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6l7-3Zm0 6a2 2 0 1 0 0 4 2 2 0 0 0 0-4Zm0 4c-1.7 0-3 1-3 2.2 0 .4.3.8.7.8h4.6c.4 0 .7-.4.7-.8 0-1.2-1.3-2.2-3-2.2Z"
                />
            </svg>
        </Link>
    );
}
