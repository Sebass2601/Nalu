import Link from "next/link";
import { cinzel } from "@/components/ui/fonts";
import { cn } from "@/lib/utils";
import { isCourseHref, parseInline, type Block } from "./richText";

// The words of a line: plain, bold, or links. Course links carry
// `data-course-link` so the blog can count clicks on them in GA4.
export function RichInline({ text }: { text: string }) {
    return parseInline(text).map((piece, index) => {
        if (piece.type === "bold") {
            return (
                <strong key={index} className="font-semibold">
                    {piece.text}
                </strong>
            );
        }
        if (piece.type === "link") {
            const className =
                "font-medium break-words text-gold underline decoration-gold/50 underline-offset-4 transition-colors hover:text-gold-bright hover:decoration-gold-bright";
            const course = isCourseHref(piece.href) ? "" : undefined;
            if (piece.href.startsWith("/")) {
                return (
                    <Link key={index} href={piece.href} className={className} data-course-link={course}>
                        {piece.text}
                    </Link>
                );
            }
            return (
                <a
                    key={index}
                    href={piece.href}
                    className={className}
                    data-course-link={course}
                    target="_blank"
                    rel="noopener noreferrer"
                >
                    {piece.text}
                </a>
            );
        }
        return <span key={index}>{piece.text}</span>;
    });
}

// One block of an article. Lists use `overflow-hidden` so they sit beside a
// floated picture instead of running their bullets under it.
export function RichBlock({ block, className }: { block: Block; className?: string }) {
    switch (block.type) {
        case "heading": {
            const Heading = block.level === 2 ? "h2" : "h3";
            return (
                <Heading
                    className={cn(
                        cinzel.className,
                        "tracking-wide text-balance",
                        block.level === 2 ? "pt-2 text-2xl text-gold" : "text-xl text-ink-bright",
                        className
                    )}
                >
                    <RichInline text={block.text} />
                </Heading>
            );
        }
        case "list": {
            const List = block.ordered ? "ol" : "ul";
            // Room for the longest number, which would otherwise be cut off at the left.
            const digits = String((block.start ?? 1) + block.items.length - 1).length;
            return (
                <List
                    start={block.start}
                    style={block.ordered && digits > 1 ? { paddingLeft: `calc(${digits}ch + 1rem)` } : undefined}
                    className={cn(
                        "flex flex-col gap-1.5 overflow-hidden pl-6 marker:text-gold/80",
                        block.ordered ? "list-decimal" : "list-disc",
                        className
                    )}
                >
                    {block.items.map((item, index) => (
                        <li key={index}>
                            <RichInline text={item} />
                        </li>
                    ))}
                </List>
            );
        }
        default:
            return (
                <p className={cn("whitespace-pre-line", className)}>
                    <RichInline text={block.text} />
                </p>
            );
    }
}
