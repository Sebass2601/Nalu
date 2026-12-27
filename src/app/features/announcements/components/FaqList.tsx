"use client";

import { MinusIcon, PlusIcon } from "lucide-react";
import { cinzel } from "@/components/ui/fonts";
import { parseBlocks } from "@/components/prose/richText";
import { RichBlock } from "@/components/prose/RichBlock";
import type { Faq } from "@/drizzle/schema";

// An article's frequently asked questions, each opened and closed with its + / −.
//
// Plain <details>, as in the course syllabus: every answer is already in the HTML
// the server sends, the browser does the opening and closing, and the keyboard and
// screen readers know what it is. Several can be open at once.
export function FaqList({ faqs }: { faqs: Faq[] }) {
    if (faqs.length === 0) return null;

    return (
        <section aria-label="Preguntas frecuentes" className="flex flex-col gap-4">
            <h2 className={`${cinzel.className} pt-2 text-2xl tracking-wide text-balance text-gold`}>
                Preguntas frecuentes
            </h2>
            <div className="border-b border-gold/20">
                {faqs.map((faq, index) => (
                    <details key={index} className="group border-t border-gold/20">
                        {/* The whole row is the button, not just the sign. The sign goes
                            first, clear of the menu and WhatsApp buttons floating on the right. */}
                        <summary className="flex min-h-14 cursor-pointer list-none items-center gap-4 rounded-md py-3 transition-colors hover:text-gold focus-visible:ring-2 focus-visible:ring-gold/60 focus-visible:outline-none [&::-webkit-details-marker]:hidden">
                            <span
                                aria-hidden
                                className="flex size-8 shrink-0 items-center justify-center rounded-full border border-gold/50 text-gold"
                            >
                                <PlusIcon className="size-4 group-open:hidden" />
                                <MinusIcon className="hidden size-4 group-open:block" />
                            </span>
                            <h3 className="min-w-0 flex-1 font-sans text-lg leading-snug font-medium tracking-normal break-words text-ink-bright group-open:text-gold">
                                {faq.question}
                            </h3>
                        </summary>
                        <div className="flex flex-col gap-3 pb-5 pl-12 font-sans text-base leading-relaxed tracking-normal break-words text-ink-body">
                            {parseBlocks(faq.answer).map((block, i) => (
                                <RichBlock key={i} block={block} />
                            ))}
                        </div>
                    </details>
                ))}
            </div>
        </section>
    );
}
