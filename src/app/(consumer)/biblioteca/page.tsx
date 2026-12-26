import { FreshEachVisit } from "@/components/hall/FreshEachVisit";
import { HallBackLink } from "@/components/hall/HallBackLink";
import { cinzel } from "@/components/ui/fonts";
import { pageMetadata } from "@/lib/pageMetadata";
import { LibraryHall } from "@/app/features/biblioteca/components/LibraryHall";
import { getPublishedLibros } from "@/app/features/biblioteca/db/bibliotecaFeed";

export const metadata = pageMetadata({
    path: "/biblioteca",
    title: "Biblioteca de Nalu",
    description:
        "La Biblioteca de Nalu: reseñas de libros sobre los saberes del Reino, con cada libro en 3D para girarlo y mirarlo de cerca.",
});

// The Biblioteca de Nalu: a hall of reviewed books, exactly one screen tall.
export default async function BibliotecaPage() {
    const libros = await getPublishedLibros();

    return (
        <main className={`${cinzel.className} relative h-svh min-h-80 w-full overflow-hidden bg-[#1a0e07]`}>
            <h1 className="sr-only">Biblioteca de Nalu</h1>
            <FreshEachVisit>
                <LibraryHall libros={libros} />
            </FreshEachVisit>
            <HallBackLink />
        </main>
    );
}
