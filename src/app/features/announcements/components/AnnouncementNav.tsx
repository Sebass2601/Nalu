"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { NewspaperIcon } from "lucide-react";
import { useSideMenu } from "@/components/ui/SideMenuFrame";

export type NavArticle = {
    slug: string;
    name: string;
    publishedOn: string;
    category: string | null;
};

// The blog's side menu: every published article, newest first, with buttons to
// show only one topic when there is more than one.
export function AnnouncementNav({ articles }: { articles: NavArticle[] }) {
    const params = useParams();
    const currentSlug = typeof params.slug === "string" ? params.slug : null;
    const { onNavigate } = useSideMenu();
    const [topic, setTopic] = useState<string | null>(null);

    const topics = [...new Set(articles.map(a => a.category).filter(c => c != null))].sort((a, b) =>
        a.localeCompare(b, "es")
    );
    const shown = topic == null ? articles : articles.filter(a => a.category === topic);

    const chip = (label: string, value: string | null) => (
        <button
            key={label}
            type="button"
            onClick={() => setTopic(value)}
            aria-pressed={topic === value}
            className={`rounded-full border px-2.5 py-0.5 font-sans text-xs tracking-normal transition-colors ${
                topic === value
                    ? "border-gold bg-gold/25 text-white"
                    : "border-gold/30 text-ink-body hover:border-gold/60 hover:text-ink-bright"
            }`}
        >
            {label}
        </button>
    );

    return (
        <nav aria-label="Blog de Nalu" className="flex flex-col">
            <p className="mb-4 text-xl tracking-wide text-ink-bright">Blog de Nalu</p>

            {topics.length > 1 && (
                <div className="mb-4 flex flex-wrap gap-1.5" aria-label="Categorías">
                    {chip("Todos", null)}
                    {topics.map(t => chip(t, t))}
                </div>
            )}

            {articles.length === 0 ? (
                <p className="font-sans text-sm leading-relaxed tracking-normal text-ink-meta">
                    Aún no hay artículos publicados.
                </p>
            ) : (
                <ul className="flex flex-col">
                    {shown.map(article => {
                        const isCurrent = article.slug === currentSlug;

                        return (
                            <li
                                key={article.slug}
                                className="border-t border-gold/20 py-1 first:border-t-0"
                            >
                                <Link
                                    href={`/blog/${article.slug}`}
                                    onClick={onNavigate}
                                    aria-current={isCurrent ? "page" : undefined}
                                    className={`flex items-start gap-2 rounded-lg px-2 py-1.5 text-base transition-colors ${
                                        isCurrent
                                            ? "border-l-2 border-gold bg-gold/25 text-white"
                                            : "text-ink-body hover:bg-gold/10 hover:text-ink-bright"
                                    }`}
                                >
                                    <NewspaperIcon
                                        aria-hidden
                                        className="mt-1 size-3.5 shrink-0 text-ink-meta"
                                    />
                                    {/* Name above, date and topic below, so every
                                        tab has the same shape however long the name. */}
                                    <span className="flex min-w-0 flex-col">
                                        <span>{article.name}</span>
                                        <span
                                            className={`font-sans text-xs tracking-normal ${
                                                isCurrent ? "text-white/70" : "text-ink-meta"
                                            }`}
                                        >
                                            {article.publishedOn}
                                            {article.category && ` · ${article.category}`}
                                        </span>
                                    </span>
                                </Link>
                            </li>
                        );
                    })}
                </ul>
            )}
        </nav>
    );
}
