"use client";

import type { GalleryImage } from "@/components/prose/ImageGallery";
import { ProseWithImages } from "@/components/prose/ProseWithImages";
import type { Faq } from "@/drizzle/schema";
import { FaqList } from "./FaqList";

// Everything an article says: its text, then its questions. One client component for
// both, so that they reach the page as a single piece of data (see ProseWithImages).
export function ArticleBody({
    content,
    images,
    faqs,
}: {
    content: string | null;
    images: GalleryImage[];
    faqs: Faq[];
}) {
    return (
        <div className="flex flex-col gap-10">
            <ProseWithImages content={content} images={images} rich />
            <FaqList faqs={faqs} />
        </div>
    );
}
