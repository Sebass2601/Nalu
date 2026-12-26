import Link from "next/link";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { BibliotecaList } from "@/app/features/biblioteca/components/BibliotecaList";
import { getLibros } from "@/app/features/biblioteca/db/biblioteca";
import { requireAdmin } from "@/app/features/users/actions/currentUser";

export default async function AdminBibliotecaPage() {
    await requireAdmin();
    const libros = await getLibros();

    return (
        <div className="container mx-auto px-6 pt-6 pb-52">
            <PageHeader title="Biblioteca">
                <div className="flex flex-wrap gap-2">
                    <Button asChild variant="outline">
                        <Link href="/biblioteca">Ver la biblioteca</Link>
                    </Button>
                    <Button asChild>
                        <Link href="/admin/biblioteca/new">Nuevo Libro</Link>
                    </Button>
                </div>
            </PageHeader>

            {libros.length === 0 ? (
                <p className="text-muted-foreground">
                    Todavía no hay libros. El primero que publiques aparecerá en
                    /biblioteca, después del video.
                </p>
            ) : (
                <>
                    <p className="mb-4 text-sm text-muted-foreground">
                        Se ordenan solos por orden alfabético, igual que en la página.
                    </p>
                    <BibliotecaList libros={libros} />
                </>
            )}
        </div>
    );
}
