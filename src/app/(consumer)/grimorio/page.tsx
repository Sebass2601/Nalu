import { cinzel } from "@/components/ui/fonts";
import { BackLink } from "@/components/ui/BackToHomeLink";
import { CarvedBackdrop } from "@/components/ui/CarvedBackdrop";
import { pageMetadata } from "@/lib/pageMetadata";
import { GrimorioBook } from "@/app/features/grimorio/components/GrimorioBook";
import { getPublishedGrimorio } from "@/app/features/grimorio/db/grimorioFeed";

export const metadata = pageMetadata({
    path: "/grimorio",
    title: "Grimorio de Nalu",
    description:
        "El Grimorio de Nalu: lecturas breves y gratuitas sobre los saberes del Reino, en un libro que se abre y se lee página a página.",
});

// The Grimorio de Nalu: short free readings, bound as a book.
export default async function GrimorioPage() {
    const entries = await getPublishedGrimorio();

    return (
        // Clipped sideways because a turning page swings out past the left edge.
        <main
            className={`${cinzel.className} relative flex min-h-svh w-full flex-col items-center gap-4 overflow-x-clip px-4 pt-22 pb-14`}
        >
            <CarvedBackdrop />
            <h1 className="sr-only">Grimorio de Nalu</h1>
            <div className="w-full max-w-6xl">
                <BackLink href="/">Volver al castillo</BackLink>
            </div>
            <GrimorioBook entries={entries} />
        </main>
    );
}
