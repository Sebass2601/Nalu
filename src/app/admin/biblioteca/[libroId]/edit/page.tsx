import { notFound } from "next/navigation";
import { PageHeader } from "@/components/PageHeader";
import { BibliotecaForm } from "@/app/features/biblioteca/components/BibliotecaForm";
import { getLibro } from "@/app/features/biblioteca/db/biblioteca";
import { requireAdmin } from "@/app/features/users/actions/currentUser";

export default async function EditLibroPage({
    params,
}: {
    params: Promise<{ libroId: string }>;
}) {
    await requireAdmin();
    const { libroId } = await params;
    const libro = await getLibro(libroId);

    if (libro == null) notFound();

    return (
        <div className="container mx-auto px-6 py-6">
            <PageHeader title="Editar Libro" />
            <BibliotecaForm libro={libro} />
        </div>
    );
}
