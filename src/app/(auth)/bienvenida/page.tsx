import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/app/features/users/actions/currentUser";
import { signOutAction } from "@/app/features/users/actions/signOut";
import { cinzel } from "@/components/ui/fonts";
import { env } from "@/data/env/server";
import { safeCallbackPath } from "@/lib/returnPath";
import { WelcomeForm } from "./WelcomeForm";

export const metadata: Metadata = {
    title: "Bienvenida",
    robots: { index: false },
};

type SearchParams = Promise<Record<"next" | "callbackUrl", string | string[] | undefined>>;

// The last step of a new Google account: the two checkboxes the sign-up form shows.
// No way back to the castle here, only forward or out.
export default function WelcomePage({ searchParams }: { searchParams: SearchParams }) {
    return (
        <main className="relative min-h-screen flex items-center justify-center p-6 bg-linear-to-b from-[#0a1628] to-[#050b16]">
            <div
                className={`${cinzel.className} w-full max-w-sm rounded-2xl border border-gold/50 bg-[#0a1628]/70 backdrop-blur-md p-8 shadow-[0_0_40px_rgba(0,0,0,0.5)] flex flex-col gap-5`}
            >
                <Suspense fallback={<div className="h-56 animate-pulse rounded bg-white/5" />}>
                    <Welcome searchParams={searchParams} />
                </Suspense>
            </div>
        </main>
    );
}

async function Welcome({ searchParams }: { searchParams: SearchParams }) {
    // `callbackUrl` when Auth.js sends them, `next` when TermsGate does.
    const { next, callbackUrl } = await searchParams;
    const destination = safeCallbackPath(next ?? callbackUrl, env.AUTH_URL);

    const { user } = await getCurrentUser({ withFullUser: true });
    if (user == null) redirect("/login");
    if ("termsAcceptedAt" in user && user.termsAcceptedAt != null) redirect(destination);

    return (
        <>
            <WelcomeForm next={destination} />
            <form action={signOutAction} className="text-center">
                <button
                    type="submit"
                    className="cursor-pointer font-sans text-sm text-ink-meta underline hover:text-ink-bright"
                >
                    Ahora no, cerrar sesión
                </button>
            </form>
        </>
    );
}
