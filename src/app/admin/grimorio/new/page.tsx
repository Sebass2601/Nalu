import { PageHeader } from "@/components/PageHeader";
import { GrimorioForm } from "@/app/features/grimorio/components/GrimorioForm";
import { requireAdmin } from "@/app/features/users/actions/currentUser";

export default async function NewGrimorioPage() {
    await requireAdmin();

    return (
        <div className="container mx-auto px-6 py-6">
            <PageHeader title="Nuevo Contenido" />
            <GrimorioForm />
        </div>
    );
}
