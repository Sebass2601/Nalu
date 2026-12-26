import Link from "next/link";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { SortableGrimorioList } from "@/app/features/grimorio/components/SortableGrimorioList";
import { getGrimorioEntries } from "@/app/features/grimorio/db/grimorio";
import { requireAdmin } from "@/app/features/users/actions/currentUser";

export default async function AdminGrimorioPage() {
    await requireAdmin();
    const entries = await getGrimorioEntries();

    return (
        <div className="container mx-auto px-6 pt-6 pb-52">
            <PageHeader title="Grimorio">
                <div className="flex flex-wrap gap-2">
                    <Button asChild variant="outline">
                        <Link href="/grimorio">Ver el libro</Link>
                    </Button>
                    <Button asChild>
                        <Link href="/admin/grimorio/new">Nuevo Contenido</Link>
                    </Button>
                </div>
            </PageHeader>

            {entries.length === 0 ? (
                <p className="text-muted-foreground">
                    Todavía no hay contenidos. El primero que publiques aparecerá
                    en /grimorio.
                </p>
            ) : (
                <>
                    <p className="mb-4 text-sm text-muted-foreground">
                        Arrastra los contenidos para cambiar su orden en el libro.
                    </p>
                    <SortableGrimorioList entries={entries} />
                </>
            )}
        </div>
    );
}
