import { PageHeader } from "@/components/PageHeader";
import { GaleriaForm } from "@/app/features/galeria/components/GaleriaForm";
import { requireAdmin } from "@/app/features/users/actions/currentUser";

export default async function NewCuadroPage() {
    await requireAdmin();

    return (
        <div className="container mx-auto px-6 py-6">
            <PageHeader title="Nuevo Cuadro" />
            <GaleriaForm />
        </div>
    );
}
