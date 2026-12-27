"use client";

import type { ReactNode } from "react";

declare global {
    interface Window {
        gtag?: (...args: unknown[]) => void;
    }
}

// Counts, in GA4, the clicks from an article on links to a course (the links
// marked `data-course-link`), as the event `blog_course_click`.
//
// `window.gtag` exists only once Google Analytics has loaded, which in Europe
// means only after the visitor accepted cookies; without it nothing is sent.
export function CourseClickTracker({
    articleSlug,
    articleTitle,
    category,
    children,
}: {
    articleSlug: string;
    articleTitle: string;
    category: string | null;
    children: ReactNode;
}) {
    return (
        <div
            onClickCapture={event => {
                const link = (event.target as Element).closest<HTMLAnchorElement>("a[data-course-link]");
                if (link == null || typeof window.gtag !== "function") return;

                const url = new URL(link.href, window.location.href);
                window.gtag("event", "blog_course_click", {
                    article_slug: articleSlug,
                    article_title: articleTitle,
                    article_category: category ?? "(sin categoría)",
                    link_url: url.origin === window.location.origin ? url.pathname : url.href,
                    link_text: link.textContent?.trim().slice(0, 100) ?? "",
                });
            }}
        >
            {children}
        </div>
    );
}
