import { PageHeader } from "@/components/PageHeader";
import { BibliotecaForm } from "@/app/features/biblioteca/components/BibliotecaForm";
import { requireAdmin } from "@/app/features/users/actions/currentUser";

export default async function NewLibroPage() {
    await requireAdmin();

    return (
        <div className="container mx-auto px-6 py-6">
            <PageHeader title="Nuevo Libro" />
            <BibliotecaForm />
        </div>
    );
}
