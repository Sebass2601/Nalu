import { ArrowLeftIcon } from "lucide-react";
import Link from "next/link";
import { cinzel } from "@/components/ui/fonts";
import { pageMetadata } from "@/lib/pageMetadata";
import { GalleryHall } from "@/app/features/galeria/components/GalleryHall";
import { getPublishedCuadros } from "@/app/features/galeria/db/galeriaFeed";

export const metadata = pageMetadata({
    path: "/galeria",
    title: "Galería de Nalu",
    description:
        "La Galería de Nalu: un salón de arte que se recorre de lado a lado, con cuadros que puedes girar y mirar de cerca.",
});

// The Galería de Nalu: a museum wall, exactly one screen tall.
export default async function GaleriaPage() {
    const cuadros = await getPublishedCuadros();

    return (
        <main className={`${cinzel.className} relative h-svh min-h-80 w-full overflow-hidden bg-[#8f5d3b]`}>
            <h1 className="sr-only">Galería de Nalu</h1>
            <GalleryHall cuadros={cuadros} />
            {/* On a plate of its own: the wall is too pale for the words that
                lead back on every other page. */}
            <Link
                href="/"
                aria-label="Volver al castillo"
                className="absolute top-21 left-3 z-30 flex h-10 items-center gap-2 rounded-full border border-gold/50 bg-[#0a1628]/80 px-2.5 text-sm tracking-wider text-ink shadow-lg shadow-black/40 backdrop-blur-sm transition-colors hover:border-gold hover:text-ink-bright focus-visible:ring-2 focus-visible:ring-gold/60 focus-visible:outline-none sm:px-4"
            >
                <ArrowLeftIcon aria-hidden className="size-5 text-gold" />
                <span className="hidden sm:inline">Volver al castillo</span>
            </Link>
        </main>
    );
}
