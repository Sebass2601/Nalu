import { PageHeader } from "@/components/PageHeader";
import { AnnouncementForm } from "@/app/features/announcements/components/AnnouncementForm";
import { getBlogCategories } from "@/app/features/announcements/db/blogCategories";
import { getPublicProductLinks } from "@/app/features/products/db/products";
import { requireAdmin } from "@/app/features/users/actions/currentUser";

export default async function NewBlogArticlePage() {
    await requireAdmin();
    const [categories, courses] = await Promise.all([getBlogCategories(), getPublicProductLinks()]);

    return (
        <div className="container my-6">
            <PageHeader title="Nuevo artículo" />
            <AnnouncementForm categories={categories} courses={courses} />
        </div>
    );
}
