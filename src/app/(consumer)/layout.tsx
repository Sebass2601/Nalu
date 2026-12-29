import { ReactNode, Suspense } from "react";
import Link from "next/link";
import Image from "next/image";
import { Cinzel } from "next/font/google";
import { CastleIcon } from "lucide-react";
import { NavBarFrame } from "@/components/ui/NavBarFrame";
import { NavItem } from "@/components/ui/NavItem";
import { UserMenu } from "@/components/ui/UserMenu";
import { ContactWidget } from "@/components/ui/ContactWidget";
import { CornerStack } from "@/components/ui/CornerStack";
import { SalonMenu } from "@/components/ui/SalonMenu";
import { LegalFooter } from "@/components/ui/LegalFooter";
import { SamhainAnnouncement } from "@/app/features/products/components/SamhainAnnouncement";
import { VerifyEmailReminder } from "@/app/features/users/components/VerifyEmailReminder";
import { TermsGate } from "@/app/features/blogEmails/components/TermsGate";
import { AdminShortcut } from "@/app/features/users/components/AdminShortcut";



const cinzel = Cinzel({ subsets: ["latin"] });

export default function ConsumerLayout({
    children
}: Readonly<{ children: ReactNode }>) {
    return (
        <>
        <Suspense fallback={<NavbarShell />}>
            <Navbar />
        </Suspense>
        {/* "Confirma tu email", for signed-in members who have not yet. Its
            own boundary because it waits on the session; no fallback, since
            it floats over the page rather than taking room in it. */}
        <Suspense fallback={null}>
            <VerifyEmailReminder />
        </Suspense>
        {/* Sends a new Google account that skipped /bienvenida back to it. */}
        <Suspense fallback={null}>
            <TermsGate />
        </Suspense>
        {/* `relative` is the anchor LegalFooter pins itself to: the bottom of
            the page, whether that is the end of a long scroll or the bottom
            edge of the one-screen salon. `flex-1` stretches it to fill a short
            page, so the link still sits at the bottom of the window there.
            No z-index — that would make this a stacking context and trap the
            `-z-10` CarvedBackdrop the pages paint behind themselves. */}
        <div className="relative flex-1">
            {children}
            <LegalFooter />
        </div>
        {/* Fixed to the corner of every consumer page, so a question never
            depends on the visitor being on the right one. Mounted here rather
            than in the root layout deliberately: the admin side is the school's
            own workspace, and a permanent floating mark over the course editor
            is in the way rather than useful.

            Going up from it: the menu of the school's other pages, and then the
            admin's own two buttons, for admins only. Those have a boundary of
            their own because they wait on the session. */}
        <CornerStack>
            <ContactWidget />
            <SalonMenu />
            <Suspense fallback={null}>
                <AdminShortcut />
            </Suspense>
        </CornerStack>
        {/* The Samhain sale, announced once per visit on whichever page the
            visitor arrives at — which is why it lives here and not on the home
            page: people land on a course someone sent them a link to. It
            renders nothing at all unless a promotion is running, so the rest of
            the year this line costs a cached query and draws nothing.

            Its own boundary because whether a sale is still on depends on the
            time of the request. With no fallback: there is nothing to hold a
            place for, since the panel opens over the page rather than in it.

            Consumer side only, for the reason the contact mark is. An admin
            setting up a promotion should not be told about it. */}
        <Suspense fallback={null}>
            <SamhainAnnouncement />
        </Suspense>
        </>
    );
}

// Static bar rendered instantly while the session streams in
function NavbarShell() {
    return <NavBarFrame />;
}

// Three things and nothing else: the logo, the two doorways, and you (your
// picture, or the way to sign in). With so little in it, each is drawn as large
// as the 72px bar allows.
function Navbar() {
    return (
        <NavBarFrame>
            {/* On a phone the doorways take the middle of whatever the two
                corners leave; from `md` up there is room to spare, so they
                centre in the bar itself. */}
            <div
                className={`${cinzel.className} flex h-full items-center justify-between px-2 sm:px-4 lg:px-8`}
            >
                <Link href="/" className="inline-flex shrink-0 items-center">
                    <Image
                        src="/nalu_logo.png"
                        alt="Nalu logo"
                        // The largest it is drawn, so its thin lines stay sharp.
                        width={80}
                        height={80}
                        // Scaled up into the empty margin the file carries.
                        className="h-13.5 w-13.5 scale-120 sm:h-15 sm:w-15 lg:h-16.5 lg:w-16.5"
                        // Next 16 deprecated `priority` in favour of `preload`,
                        // but the docs steer to `loading="eager"` in most cases
                        // and this is one: the mark is about 80px wide and never the
                        // largest thing painted, so it wants to skip lazy-loading
                        // without taking a preload slot. On the two parallax
                        // pages that slot belongs to the artwork, which is both
                        // the hero and a CSS background the browser would
                        // otherwise find late.
                        loading="eager"
                    />
                </Link>

                <div className="flex items-center gap-1 min-[375px]:gap-2 sm:gap-3 md:absolute md:left-1/2 md:-translate-x-1/2 lg:gap-6">
                    {/* The castle, which is the home page: the way to every
                        course, so it stays lit on the catalogue and category
                        pages it leads into. */}
                    <NavItem
                        href="/"
                        label="Cursos"
                        // Cropped to the drawing, which leaves a margin in its own box.
                        icon={<CastleIcon aria-hidden viewBox="1 1 22 22" />}
                        alsoCurrentOn={["/products", "/categories"]}
                    />
                    <NavDivider />
                    {/* Visitors see the same doorways a member does. The page
                        behind this one greets a signed-out visitor with its own
                        panel, so it needs no session to be worth opening. */}
                    <NavItem href="/courses" label="Mis Cursos" icon={<BookMark />} />
                    {/* "Más" stood here, leading to the salon at /mas. The page
                        is hidden for now (see `redirects` in next.config.ts);
                        what it led to is in `SalonMenu`, in the corner. */}
                    {/* Suscripción had its plaque here, linking to /subscription
                        for a member and /subscribe for a visitor. The doorway is
                        gone because subscriptions are switched off, not because
                        they were removed: /subscribe, /subscription and
                        /subscription-management still work if you type them.

                        Compras is no longer a doorway of its own either; it
                        lives under the avatar with the other account screens.

                        Admin is not in the row: it is in the stack of discs in
                        the corner (`AdminShortcut`), so the row is the
                        same for everyone. */}
                </div>

                {/* `UserMenu` decides between the avatar and the sign-in
                    doorway on its own. */}
                <div className="shrink-0">
                    <UserMenu />
                </div>
            </div>
        </NavBarFrame>
    );
}

// The closed book "Mis Cursos" has always been marked with.
function BookMark() {
    return (
        <svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="2 2 20 20">
            <path
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M5 19V4a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v13H7a2 2 0 0 0-2 2Zm0 0a2 2 0 0 0 2 2h12M9 3v14m7 0v4"
            />
        </svg>
    );
}

// The rule between the two doorways: a gold hairline fading out at both ends.
function NavDivider() {
    return <span aria-hidden className="h-9 w-px shrink-0 bg-linear-to-b from-transparent via-gold/60 to-transparent" />;
}
