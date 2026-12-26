import { notFound } from "next/navigation";
import { PageHeader } from "@/components/PageHeader";
import { GrimorioForm } from "@/app/features/grimorio/components/GrimorioForm";
import { getGrimorioEntry } from "@/app/features/grimorio/db/grimorio";
import { requireAdmin } from "@/app/features/users/actions/currentUser";

export default async function EditGrimorioPage({
    params,
}: {
    params: Promise<{ grimorioId: string }>;
}) {
    await requireAdmin();
    const { grimorioId } = await params;
    const entry = await getGrimorioEntry(grimorioId);

    if (entry == null) return notFound();

    return (
        <div className="container mx-auto px-6 py-6">
            <PageHeader title={`Editar ${entry.name}`} />
            <GrimorioForm entry={entry} />
        </div>
    );
}
