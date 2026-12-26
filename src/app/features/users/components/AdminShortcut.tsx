import Link from "next/link";
import { AdminPagesMenu } from "./AdminPagesMenu";
import { getCurrentUser } from "@/app/features/users/actions/currentUser";

// The admin's two discs, for admins only: the way into the panel and, on top of
// it, the menu of its sections. Both go in the page's `CornerStack`, in the same
// navy-and-gold chrome as the rest of it, so the navbar keeps its whole width
// for the three doorways every visitor uses.
//
// The user read is React-cached, so asking again here after the navbar has
// asked costs nothing.
export async function AdminShortcut() {
    const { user } = await getCurrentUser();
    if (user?.role !== "admin") return null;

    return (
        <>
        <Link
            href="/admin"
            aria-label="Panel de administración"
            title="Panel de administración"
            className="flex size-14 items-center justify-center rounded-full border border-gold/50 bg-[#0a1628]/95 text-gold shadow-lg shadow-black/40 backdrop-blur-md transition-all duration-200 hover:border-gold hover:bg-[#0a1628] hover:text-gold-bright focus-visible:ring-2 focus-visible:ring-gold/60 focus-visible:outline-none active:translate-y-px sm:size-16"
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
        <AdminPagesMenu />
        </>
    );
}
