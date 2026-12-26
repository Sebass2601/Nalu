import { FreshEachVisit } from "@/components/hall/FreshEachVisit";
import { HallBackLink } from "@/components/hall/HallBackLink";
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
            <FreshEachVisit>
                <GalleryHall cuadros={cuadros} />
            </FreshEachVisit>
            <HallBackLink />
        </main>
    );
}
