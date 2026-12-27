"use client";

// A client component so the text reaches the page as one piece of data. Rendered on
// the server alone, a long text is streamed to the browser in many small pieces, and
// one of them can be given the name of another part of the page: the browser then puts
// the wrong one in place, and the article and the navbar go missing (React #37078).
// The words are in the HTML either way.

import { Fragment } from "react";

import { cn } from "@/lib/utils";
import {
    ImageGallery,
    type GalleryImage,
    type PagedGallery,
} from "./ImageGallery";
import { splitIntoBoldSegments } from "./inlineBold";
import { splitIntoParagraphs } from "./paragraphs";
import { RichBlock } from "./RichBlock";
import { parseBlocks } from "./richText";

// One paragraph, with any *asterisked* stretches drawn bold.
//
// The segments become React elements rather than a string of HTML. That is the
// load-bearing choice: this text is whatever an admin typed into a textarea, and
// handing it to `dangerouslySetInnerHTML` would make every tag in it live markup
// on a page other people read. Built this way, React escapes each segment as it
// always did, and the only thing the asterisks can produce is a `<strong>`.
//
// `font-semibold` is set rather than left to the browser. Tailwind's reset gives
// `strong` a weight of `bolder`, which against this site's base of 500 computes
// to 700 — the top rung of the ladder described in `globals.css`, and more than
// a word inside a sentence should claim. 600 is the one step up that ladder
// means. Geist is a variable font, so it is drawn as a true 600 rather than a
// smeared 500.
//
// `whitespace-pre-line` is what makes a single newline visible. The admin types
// a list a line at a time, and HTML left alone collapses every one of those
// newlines into a space and runs the lines together into one block of prose —
// which is the bug this fixes. `pre-line` keeps the newlines and still wraps a
// long line normally, so what the textarea shows is what the page draws. Blank
// lines are not involved: those were already cut into separate paragraphs
// before the text reached here, and still open the wider gap between them.
//
// The product page sets the same class on its description, so this is a rule
// the site already had in one place rather than a new one invented here.
function Paragraph({ text, className }: { text: string; className?: string }) {
    return (
        <p className={cn("whitespace-pre-line", className)}>
            {splitIntoBoldSegments(text).map((segment, index) =>
                segment.bold ? (
                    <strong key={index} className="font-semibold">
                        {segment.text}
                    </strong>
                ) : (
                    // A fragment, not a span: an extra element here would be a
                    // second box for the line to break inside, and the plain
                    // stretches are meant to be indistinguishable from the text
                    // they were cut out of.
                    <Fragment key={index}>{segment.text}</Fragment>
                ),
            )}
        </p>
    );
}

// A piece of writing with its pictures set into it: an opening passage across the
// full width, then the picture floated into the left of the text with the rest of
// the writing flowing around and below it.
//
// This is the layout of a text lesson, and now also of an announcement. It was
// private to the lesson body until the second one arrived; sharing it is what
// keeps the two from drifting into two different-looking pages that were meant to
// look the same.
//
// Every word is set the same way: `font-sans`, one size, one colour. Nothing is
// promoted or coloured on any rule the code invents — the one thing that varies
// is weight, and only where the admin asked for it with *asterisks*. A heading
// is still never inferred from the shape of a line.
//
// The font override is the load-bearing part. Both pages sit inside layouts that
// set Cinzel, and Cinzel is an inscriptional face with no lowercase — it draws
// small capitals in its place. That is right for a title and unreadable at the
// length of a body, which is what this is fixing.
//
// Gold is left to the caller's heading. Inside here nothing is gold, so a reader
// can tell at a glance what is a heading and what is the text.
export function ProseWithImages({
    content,
    images,
    paged,
    rich = false,
}: {
    content: string | null;
    images: GalleryImage[];
    // Present when the text is being cut into pages of a fixed height.
    paged?: PagedGallery;
    // Reads the blog editor's marks: subheadings, lists and links (see richText.ts).
    rich?: boolean;
}) {
    if (rich) return <RichProse content={content} images={images} paged={paged} />;

    const paragraphs = splitIntoParagraphs(content);

    // With more than one paragraph the first one runs full width and the picture
    // starts below it, so the page opens with prose rather than with an image
    // pinned to the corner. A single paragraph has nothing to put above it, so
    // the picture simply starts at the top.
    const hasLead = paragraphs.length > 1;
    const lead = hasLead ? paragraphs[0] : null;
    const rest = hasLead ? paragraphs.slice(1) : paragraphs;

    // `select-none` covers the whole passage rather than each paragraph, so a
    // drag that starts in one paragraph and ends in another still selects
    // nothing. It discourages lifting the text wholesale; it is not a lock — the
    // words are in the HTML either way — so nothing here depends on it holding.
    return (
        <div
            className={cn(
                "select-none font-sans text-base leading-relaxed tracking-normal text-ink-body",
                // Plain blocks when paged: Safari will not break a flex
                // container across columns, which is what a page is.
                !paged && "flex flex-col gap-4",
            )}
        >
            {lead && (
                <Paragraph
                    text={lead}
                    className={paged && "mb-4"}
                />
            )}

            {/* The float and the text it wraps around must share one container,
                or the text has nothing to wrap against. The `after:` clearfix
                makes that container enclose the float, which is what stops a tall
                picture from spilling past the end of the text and over whatever
                sits below it. */}
            <div className="after:block after:clear-both after:content-['']">
                <ImageGallery images={images} paged={paged} />
                {rest.map((paragraph, index) => (
                    <Paragraph
                        key={index}
                        text={paragraph}
                        className="mb-4 last:mb-0"
                    />
                ))}
            </div>
        </div>
    );
}

// The same layout with the blog's marks read: an opening paragraph across the
// full width, then the picture floated beside the rest.
//
// The blog's words can be selected and copied, addresses included, unlike the
// plain text above, which lessons and the salon's rooms use.
function RichProse({
    content,
    images,
    paged,
}: {
    content: string | null;
    images: GalleryImage[];
    paged?: PagedGallery;
}) {
    const blocks = parseBlocks(content);
    const hasLead = blocks.length > 1 && blocks[0].type === "paragraph";
    const lead = hasLead ? blocks[0] : null;
    const rest = hasLead ? blocks.slice(1) : blocks;

    return (
        <div
            className={cn(
                "font-sans text-base leading-relaxed tracking-normal text-ink-body",
                !paged && "flex flex-col gap-4",
            )}
        >
            {lead && <RichBlock block={lead} className={paged && "mb-4"} />}
            <div className="after:block after:clear-both after:content-['']">
                <ImageGallery images={images} paged={paged} />
                {rest.map((block, index) => (
                    <RichBlock key={index} block={block} className="mb-4 last:mb-0" />
                ))}
            </div>
        </div>
    );
}
