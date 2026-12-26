import type { Viewport } from "next";
import { ReactNode, Suspense } from "react";
import Link from "next/link";
import Image from "next/image";
import { Cinzel } from "next/font/google";
import { requireAdmin } from "@/app/features/users/actions/currentUser";
import { NavBarFrame } from "@/components/ui/NavBarFrame";
import { UserMenu } from "@/components/ui/UserMenu";
import { CornerStack } from "@/components/ui/CornerStack";
import { AdminShortcut } from "@/app/features/users/components/AdminShortcut";



const cinzel = Cinzel({ subsets: ["latin"] });

// Viewport is merged root-to-leaf with duplicate keys replaced, so this keeps
// the root's navy `themeColor` (the admin navbar is the same navy) while
// overriding only the colour scheme: admin content is light, so UA-drawn parts
// — form controls, scrollbars — should render light here rather than dark.
export const viewport: Viewport = {
    colorScheme: "light",
};

export default function AdminLayout({
    children
}: Readonly<{ children: ReactNode }>) {
    // The bar itself renders instantly in the prerendered shell; the avatar
    // inside it waits on the session and streams in a moment later.
    //
    // The dynamic auth gate is isolated behind its own <Suspense> so reading
    // the session (which touches cookies) doesn't block the route either.
    return (
        <>
        <Suspense fallback={<NavBarFrame />}>
            <Navbar />
        </Suspense>
        {/* An opaque white surface over the navy canvas, so the admin pages
            that paint no background of their own (the new/edit forms) stay
            light. Pages with their own background, like the navy dashboard,
            simply draw over it. min-h-dvh includes the padding under
            border-box, so this adds no scroll of its own.

            `color-scheme: light` and an explicit text colour are both
            load-bearing, not decoration. The document declares
            `colorScheme: "dark"` in the root layout's viewport metadata, which
            is right for the navy consumer site — but it also switches the
            BROWSER'S OWN defaults: the initial text colour becomes white and
            form controls render dark-side-up. Painting a white background here
            without overriding that left every piece of text that does not set
            its own colour — form labels, fieldset legends, and the values typed
            into inputs — as white on white. The red required asterisk and the
            grey field descriptions stayed visible only because they each carry
            an explicit colour, which is what made the failure look like
            "the form lost its labels" rather than "the surface lost its
            foreground".

            The rule this encodes: a surface that overrides the background must
            also declare the foreground and the colour scheme that go with it. */}
        {/* The bottom padding lets the last row of a form or table scroll clear
            of the two discs in the corner. */}
        <main className="pt-18 min-h-dvh bg-white text-neutral-900 [color-scheme:light] has-[form,table]:pb-44">
            <Suspense fallback={null}>
                <AdminGate>{children}</AdminGate>
            </Suspense>
        </main>
        {/* The same two discs admins have on the consumer side: the panel's
            door, and above it the menu of admin sections. */}
        <CornerStack>
            <Suspense fallback={null}>
                <AdminShortcut />
            </Suspense>
        </CornerStack>
        </>
    );
}

// Secure initial gate: proxy.ts is only an optimistic pre-filter, so this
// checks the current database role before any admin content streams in. Each
// admin page repeats the memoized check because layouts do not rerender on
// every client navigation; Server Actions and upload handlers check it too.
async function AdminGate({ children }: { children: ReactNode }) {
    await requireAdmin();
    return <>{children}</>;
}

// The same bar as the consumer side, without its doorways: the admin sections
// are reached from `AdminPagesMenu`, in the corner of every page.
function Navbar() {
    return (
        <NavBarFrame>
            <div className={`${cinzel.className} flex h-full items-center`}>
                <Link
                    href="/"
                    className="absolute top-1/2 left-2 inline-flex -translate-y-1/2 items-center sm:left-4"
                >
                    <Image
                        src="/nalu_logo.png"
                        alt="Nalu logo"
                        width={66}
                        height={66}
                        className="h-13.5 w-13.5 lg:h-16.5 lg:w-16.5"
                        // See the consumer bar: `priority` is deprecated in
                        // Next 16, and eager loading is what this mark actually
                        // wanted.
                        loading="eager"
                    />
                </Link>

                {/* Same right corner as the consumer bar, mirroring the logo.
                    The admin bar had no way out of it at all — signing out
                    meant walking back to the consumer side first. The four
                    screens behind it are an admin's own account, not admin
                    tooling. */}
                <div className="absolute top-1/2 right-4 -translate-y-1/2 sm:right-8">
                    <UserMenu />
                </div>
            </div>
        </NavBarFrame>
    );
}
