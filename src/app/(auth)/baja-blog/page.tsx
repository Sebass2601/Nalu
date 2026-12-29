import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { z } from "zod";
import { UnsubscribeCard } from "@/app/features/blogEmails/components/UnsubscribeCard";
import { getBlogEmailsByToken } from "@/app/features/blogEmails/db/subscribers";
import { BackToCastleLink } from "@/components/ui/BackToHomeLink";
import { cinzel } from "@/components/ui/fonts";

export const metadata: Metadata = {
    title: "Correos del blog",
    robots: { index: false },
};

type SearchParams = Promise<{ t?: string | string[] }>;

// Where the "stop receiving these" link of a blog email leads. Opening it changes
// nothing, only the button does: mail scanners open every link they find.
export default function UnsubscribePage({ searchParams }: { searchParams: SearchParams }) {
    return (
        <main className="relative min-h-screen flex items-center justify-center p-6 bg-linear-to-b from-[#0a1628] to-[#050b16]">
            <BackToCastleLink />

            <div
                className={`${cinzel.className} w-full max-w-sm rounded-2xl border border-gold/50 bg-[#0a1628]/70 backdrop-blur-md p-8 shadow-[0_0_40px_rgba(0,0,0,0.5)] flex flex-col gap-5`}
            >
                <Suspense fallback={<div className="h-40 animate-pulse rounded bg-white/5" />}>
                    <Unsubscribe searchParams={searchParams} />
                </Suspense>
            </div>
        </main>
    );
}

async function Unsubscribe({ searchParams }: { searchParams: SearchParams }) {
    const token = z.uuid().safeParse((await searchParams).t);
    const subscribed = token.success ? await getBlogEmailsByToken(token.data) : null;

    if (!token.success || subscribed == null) {
        return (
            <div className="flex flex-col gap-4 text-center">
                <h1 className="text-2xl tracking-widest text-ink-bright">Enlace no válido</h1>
                <p className="font-sans text-sm leading-relaxed text-ink-body">
                    Puedes desactivar los correos del blog desde tu perfil.
                </p>
                <Link
                    href="/profile"
                    className="rounded-md bg-gold px-4 py-2 font-bold tracking-widest text-[#0a1628] hover:bg-gold-bright"
                >
                    Ir a mi perfil
                </Link>
            </div>
        );
    }

    return <UnsubscribeCard token={token.data} subscribed={subscribed} />;
}
