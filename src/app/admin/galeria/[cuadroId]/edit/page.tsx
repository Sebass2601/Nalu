import { notFound } from "next/navigation";
import { PageHeader } from "@/components/PageHeader";
import { GaleriaForm } from "@/app/features/galeria/components/GaleriaForm";
import { getCuadro } from "@/app/features/galeria/db/galeria";
import { requireAdmin } from "@/app/features/users/actions/currentUser";

export default async function EditCuadroPage({
    params,
}: {
    params: Promise<{ cuadroId: string }>;
}) {
    await requireAdmin();
    const { cuadroId } = await params;
    const cuadro = await getCuadro(cuadroId);

    if (cuadro == null) notFound();

    return (
        <div className="container mx-auto px-6 py-6">
            <PageHeader title="Editar Cuadro" />
            <GaleriaForm cuadro={cuadro} />
        </div>
    );
}
