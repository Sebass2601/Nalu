import { Suspense } from "react";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import type { Metadata } from "next";
import {
    findPublishedArticleRedirect,
    getPublishedAnnouncementBySlug,
} from "@/app/features/announcements/db/announcementFeed";
import { ArticleBody } from "@/app/features/announcements/components/ArticleBody";
import { CourseClickTracker } from "@/app/features/announcements/components/CourseClickTracker";
import { plainExcerpt } from "@/components/prose/richText";
import { JsonLd } from "@/components/JsonLd";
import { ReaderSkeleton } from "@/components/ui/ReaderSkeleton";
import { formatDate } from "@/lib/formatters";
import { pageMetadata, SITE_NAME, SITE_URL } from "@/lib/pageMetadata";

const DESCRIPTION_LENGTH = 160;

type Article = NonNullable<Awaited<ReturnType<typeof getPublishedAnnouncementBySlug>>>;

// The article at this address. An address that is not a current slug but used to
// be one, or an id from before slugs existed, is sent on to the current one.
async function articleOrRedirect(slug: string): Promise<Article> {
    const article = await getPublishedAnnouncementBySlug(slug);
    if (article != null) return article;

    const current = await findPublishedArticleRedirect(slug);
    if (current != null) permanentRedirect(`/blog/${current}`);
    notFound();
}

function describe(article: Article) {
    return (
        article.metaDescription?.trim() ||
        plainExcerpt(article.content, DESCRIPTION_LENGTH) ||
        undefined
    );
}

// The day the article went public; older rows may only have their creation date.
function publishedAt(article: Article) {
    return article.publishedAt ?? article.createdAt;
}

export async function generateMetadata({
    params,
}: PageProps<"/blog/[slug]">): Promise<Metadata> {
    const { slug } = await params;
    const article = await getPublishedAnnouncementBySlug(slug);

    if (article == null) return {};

    const seoTitle = article.seoTitle?.trim();
    return pageMetadata({
        path: `/blog/${article.slug}`,
        title: seoTitle || article.name,
        absoluteTitle: Boolean(seoTitle),
        description: describe(article),
        image: article.images[0]?.url,
        article: {
            publishedTime: publishedAt(article).toISOString(),
            modifiedTime: article.updatedAt.toISOString(),
            authors: [article.author],
            section: article.category?.name,
        },
    });
}

export default function BlogArticlePage({
    params,
}: PageProps<"/blog/[slug]">) {
    return (
        <Suspense fallback={<ReaderSkeleton />}>
            <BlogArticle params={params} />
        </Suspense>
    );
}

// What search engines and AI assistants read: an Article, and where it sits in
// the site (Inicio › Blog de Nalu › the article).
function structuredData(article: Article) {
    const url = `${SITE_URL}/blog/${article.slug}`;
    return [
        {
            "@context": "https://schema.org",
            "@type": "Article",
            headline: (article.seoTitle?.trim() || article.name).slice(0, 110),
            description: describe(article),
            image: article.images.length > 0 ? article.images.map(image => image.url) : [`${SITE_URL}/opengraph-image.png`],
            datePublished: publishedAt(article).toISOString(),
            dateModified: article.updatedAt.toISOString(),
            author: { "@type": "Organization", name: article.author, url: SITE_URL },
            publisher: {
                "@type": "EducationalOrganization",
                name: SITE_NAME,
                url: SITE_URL,
                logo: { "@type": "ImageObject", url: `${SITE_URL}/nalu_logo.png` },
            },
            mainEntityOfPage: { "@type": "WebPage", "@id": url },
            ...(article.category ? { articleSection: article.category.name } : {}),
            inLanguage: "es",
        },
        {
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
                { "@type": "ListItem", position: 1, name: "Inicio", item: SITE_URL },
                { "@type": "ListItem", position: 2, name: "Blog de Nalu", item: `${SITE_URL}/blog` },
                { "@type": "ListItem", position: 3, name: article.name, item: url },
            ],
        },
    ];
}

async function BlogArticle({
    params,
}: {
    params: PageProps<"/blog/[slug]">["params"];
}) {
    const { slug } = await params;
    const article = await articleOrRedirect(slug);

    const published = publishedAt(article);
    // "Actualizado" only when it changed on a later day than it went up.
    const updatedLater = formatDate(article.updatedAt) !== formatDate(published);

    return (
        <article className="flex flex-col gap-6">
            <JsonLd data={structuredData(article)} />

            <header className="flex flex-col gap-3">
                <nav aria-label="Ruta" className="font-sans text-sm tracking-normal text-ink-meta">
                    <Link href="/blog" className="hover:text-ink-bright">
                        Blog de Nalu
                    </Link>
                    {article.category && (
                        <>
                            <span aria-hidden> › </span>
                            <span>{article.category.name}</span>
                        </>
                    )}
                </nav>
                <h1 className="text-4xl tracking-wide text-gold">{article.name}</h1>
                <p className="font-sans text-sm tracking-normal text-ink-meta">
                    Por <span className="text-ink-body">{article.author}</span>
                    <span aria-hidden> · </span>
                    <time dateTime={published.toISOString()}>{formatDate(published)}</time>
                    {updatedLater && (
                        <>
                            <span aria-hidden> · </span>
                            Actualizado el{" "}
                            <time dateTime={article.updatedAt.toISOString()}>
                                {formatDate(article.updatedAt)}
                            </time>
                        </>
                    )}
                </p>
            </header>

            <CourseClickTracker
                articleSlug={article.slug}
                articleTitle={article.name}
                category={article.category?.name ?? null}
            >
                <ArticleBody content={article.content} images={article.images} faqs={article.faqs} />
            </CourseClickTracker>
        </article>
    );
}
