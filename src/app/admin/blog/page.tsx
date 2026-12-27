import Link from "next/link";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { AnnouncementTable } from "@/app/features/announcements/components/AnnouncementTable";
import { BlogCategoryManager } from "@/app/features/announcements/components/BlogCategoryManager";
import { getAnnouncements } from "@/app/features/announcements/db/announcements";
import { getBlogCategories } from "@/app/features/announcements/db/blogCategories";
import { requireAdmin } from "@/app/features/users/actions/currentUser";

// Every article of the Blog de Nalu, drafts included, and the topics they are
// filed under.
export default async function AdminBlogPage() {
    await requireAdmin();
    const [articles, categories] = await Promise.all([getAnnouncements(), getBlogCategories()]);

    return (
        <div className="min-h-[calc(100vh-5rem)] bg-white text-gray-900">
            <div className="container mx-auto flex flex-col gap-10 px-6 py-6">
                <div>
                    <PageHeader title="Blog de Nalu">
                        <Button asChild>
                            <Link href="/admin/blog/new">Nuevo artículo</Link>
                        </Button>
                    </PageHeader>

                    {articles.length === 0 ? (
                        <p className="text-muted-foreground">
                            Todavía no hay artículos. El primero que publiques aparecerá en /blog.
                        </p>
                    ) : (
                        <AnnouncementTable announcements={articles} />
                    )}
                </div>

                <BlogCategoryManager categories={categories} />
            </div>
        </div>
    );
}
