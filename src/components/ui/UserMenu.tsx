import Link from "next/link"
import { getCurrentUser } from "@/app/features/users/actions/currentUser"
import { UserMenuButton } from "./UserMenuButton"

// The last item in either navbar: the avatar when someone is signed in, the
// sign-in doorway when nobody is.
//
// Reads the database rather than the session. The JWT carries a `picture` claim
// frozen at sign-in, so a user who has just changed their photo on /profile
// would keep seeing the old one in the bar until the token rolled over. This
// read is `cache()`-deduplicated inside one render, and the navbar is already
// behind a <Suspense> boundary in both layouts, so it costs the page nothing.
export async function UserMenu() {
    const { user } = await getCurrentUser()

    if (user == null) {
        // No icon and no plaque: this one has to name itself at every width, so
        // it is its own words inside a gold outline. On a phone they stack
        // (`w-min` breaks between them), which is what lets them be this large
        // beside the logo and the two doorways. There it stands exactly as tall
        // as a doorway's plaque (`h-15`, sat 3px up like it).
        return (
            <Link
                href="/login"
                className="relative -top-0.75 inline-flex h-15 items-center justify-center rounded-xl border-2 border-gold px-1.5 text-center text-xs leading-tight font-bold text-gold transition-colors duration-200 hover:bg-gold/10 hover:text-white focus-visible:ring-2 focus-visible:ring-gold/60 focus-visible:outline-none max-sm:w-min min-[375px]:text-sm min-[412px]:px-2 min-[412px]:text-[15px] sm:h-12 sm:rounded-full sm:px-4 sm:tracking-wide sm:whitespace-nowrap lg:h-13.5 lg:px-7 lg:text-lg"
            >
                Iniciar sesión
            </Link>
        )
    }

    return <UserMenuButton name={user.name} image={user.image} />
}
