import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { cinzel } from "@/components/ui/fonts";
import { BackToCastleLink } from "@/components/ui/BackToHomeLink";

export const metadata: Metadata = {
    title: "Confirmar email",
    robots: { index: false },
};

// Where the "confirm your email" link ends up, by way of ./enlace/route.ts,
// which has already done the confirming. This page only reports the outcome,
// read from `?estado=` — so anyone can open it with either value, and that is
// harmless: it changes nothing and shows nothing about any account.
export default function VerifyEmailPage({
    searchParams,
}: {
    searchParams: Promise<{ estado?: string | string[] }>;
}) {
    return (
        <main className="relative min-h-screen flex items-center justify-center p-6 bg-linear-to-b from-[#0a1628] to-[#050b16]">
            <BackToCastleLink />

            <div
                className={`${cinzel.className} w-full max-w-sm rounded-2xl border border-gold/50 bg-[#0a1628]/70 backdrop-blur-md p-8 shadow-[0_0_40px_rgba(0,0,0,0.5)] flex flex-col gap-5`}
            >
                {/* Request-time data, so behind <Suspense>, as on /login. */}
                <Suspense fallback={<div className="h-40 animate-pulse rounded bg-white/5" />}>
                    <Outcome searchParams={searchParams} />
                </Suspense>
            </div>
        </main>
    );
}

async function Outcome({
    searchParams,
}: {
    searchParams: Promise<{ estado?: string | string[] }>;
}) {
    const confirmed = (await searchParams).estado === "ok";

    return (
        <div className="flex flex-col gap-4 text-center">
            <h1 className="text-2xl tracking-widest text-ink-bright">
                {confirmed ? "¡Email confirmado!" : "Enlace no válido"}
            </h1>
            <p className="font-sans text-sm leading-relaxed text-ink-body">
                {confirmed
                    ? "Gracias. Tu cuenta de Nalu ya está lista."
                    : "Este enlace caducó o ya se usó. Si tu email sigue sin confirmar, inicia sesión y pide otro desde el aviso en la parte superior de la página."}
            </p>
            <Link
                href="/"
                className="rounded-md bg-gold px-4 py-2 font-bold tracking-widest text-[#0a1628] hover:bg-gold-bright"
            >
                Ir a Nalu
            </Link>
        </div>
    );
}
