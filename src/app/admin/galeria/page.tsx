import Link from "next/link";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { SortableGaleriaList } from "@/app/features/galeria/components/SortableGaleriaList";
import { getCuadros } from "@/app/features/galeria/db/galeria";
import { requireAdmin } from "@/app/features/users/actions/currentUser";

export default async function AdminGaleriaPage() {
    await requireAdmin();
    const cuadros = await getCuadros();

    return (
        <div className="container mx-auto px-6 pt-6 pb-52">
            <PageHeader title="Galería">
                <div className="flex flex-wrap gap-2">
                    <Button asChild variant="outline">
                        <Link href="/galeria">Ver la galería</Link>
                    </Button>
                    <Button asChild>
                        <Link href="/admin/galeria/new">Nuevo Cuadro</Link>
                    </Button>
                </div>
            </PageHeader>

            {cuadros.length === 0 ? (
                <p className="text-muted-foreground">
                    Todavía no hay cuadros. El primero que publiques aparecerá en
                    /galeria, después del video.
                </p>
            ) : (
                <>
                    <p className="mb-4 text-sm text-muted-foreground">
                        Arrastra los cuadros para cambiar su orden en la pared.
                    </p>
                    <SortableGaleriaList cuadros={cuadros} />
                </>
            )}
        </div>
    );
}
