import { notFound } from "next/navigation";
import { PageHeader } from "@/components/PageHeader";
import { AnnouncementForm } from "@/app/features/announcements/components/AnnouncementForm";
import { getAnnouncement } from "@/app/features/announcements/db/announcements";
import { ArticleEmailStatus } from "@/app/features/blogEmails/components/ArticleEmailStatus";
import { getArticleEmailedAt } from "@/app/features/blogEmails/db/articleEmails";
import { getBlogCategories } from "@/app/features/announcements/db/blogCategories";
import { getPublicProductLinks } from "@/app/features/products/db/products";
import { requireAdmin } from "@/app/features/users/actions/currentUser";
import { formatDate } from "@/lib/formatters";

export default async function EditBlogArticlePage({
    params,
}: {
    params: Promise<{ announcementId: string }>;
}) {
    await requireAdmin();
    const { announcementId } = await params;
    const [announcement, categories, courses, emailedAt] = await Promise.all([
        getAnnouncement(announcementId),
        getBlogCategories(),
        getPublicProductLinks(),
        getArticleEmailedAt(announcementId),
    ]);

    if (announcement == null) return notFound();

    // Dates formatted here, on the server, so the browser never has to agree on
    // what day it is.
    const { publishedAt, updatedAt, ...rest } = announcement;

    return (
        <div className="container my-6">
            <PageHeader title={`Editar ${announcement.name}`} />
            {announcement.status === "public" && (
                <ArticleEmailStatus
                    id={announcement.id}
                    emailedOn={emailedAt ? formatDate(emailedAt) : null}
                />
            )}
            <AnnouncementForm
                announcement={{
                    ...rest,
                    publishedOn: publishedAt ? formatDate(publishedAt) : null,
                    updatedOn: formatDate(updatedAt),
                }}
                categories={categories}
                courses={courses}
            />
        </div>
    );
}
