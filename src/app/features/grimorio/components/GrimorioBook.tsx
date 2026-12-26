"use client";

import {
    useEffect,
    useEffectEvent,
    useRef,
    useState,
    type CSSProperties,
    type MouseEvent,
    type ReactNode,
} from "react";
import { flushSync } from "react-dom";
import Image from "next/image";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { GalleryImage, PagedGallery } from "@/components/prose/ImageGallery";
import { ProseWithImages } from "@/components/prose/ProseWithImages";
import { cinzel } from "@/components/ui/fonts";
import { MOBILE_PORTRAIT_QUERY, useMediaQuery } from "@/components/ui/PhoneOrDesktop";
import { cn } from "@/lib/utils";
import { buildLeaves, leafIndex, turn, type Leaf, type Position } from "../lib/bookLeaves";
import { SLIDE_GAP, usePageSlide, type Step } from "../lib/usePageSlide";

type GrimorioEntry = {
    id: string;
    name: string;
    content: string | null;
    images: GalleryImage[];
};

type Section = "index" | GrimorioEntry;

const sectionKey = (section: Section) => (section === "index" ? section : section.id);

// What the book opens onto while nothing is published.
const BLANK_ENTRY: GrimorioEntry = {
    id: "blank",
    name: "Muy pronto",
    content:
        "Las primeras páginas de este grimorio se están escribiendo.\n\nVuelve en unos días para leerlas.",
    images: [],
};

// A phone, held either way: its pages slide under the finger. Anywhere else they
// swing over on the spine.
const PHONE_QUERY = `${MOBILE_PORTRAIT_QUERY}, (pointer: coarse) and (max-height: 500px)`;

// Pixels between two columns, so one page's letters never show on the next.
const COLUMN_GAP = 48;

// The tallest a picture may stand, so it always fits a page with its caption.
const MAX_IMAGE_HEIGHT = "var(--book-h) * 0.45";

const BOOK_SIZE = {
    // Taller than wide. `svh` so a phone's address bar sliding away does not
    // re-cut the pages.
    "--book-h": "clamp(26rem, 100svh - 14.5rem, 54rem)",
    height: "var(--book-h)",
    width: "min(100%, var(--book-h) * 0.76)",
} as CSSProperties;

// Dark ink for everything printed on the parchment.
const PARCHMENT_INK = {
    "--color-ink-body": "#33230f",
} as CSSProperties;

// The book: closed on its cover, then the index, then one page at a time. A
// click or a tap anywhere on it turns the page, and the last page closes it
// again.
//
// It is made of sections laid end to end: the index first, then every entry.
export function GrimorioBook({ entries: published }: { entries: GrimorioEntry[] }) {
    const entries = published.length > 0 ? published : [BLANK_ENTRY];
    // An empty book has nothing to list.
    const sections: Section[] =
        published.length > 0 ? ["index", ...entries] : entries;
    const slides = useMediaQuery(PHONE_QUERY);

    const [position, setPosition] = useState<Position>(null);
    const [pageCounts, setPageCounts] = useState<number[]>([]);
    // Which picture each entry's carousel is on, by entry id.
    const [imageIndexes, setImageIndexes] = useState<Record<string, number>>({});
    // A jump from the index. Sliding, the page asked for stands in for the next
    // one until it arrives; turning, the page left behind has to stay to turn.
    const [jumpingTo, setJumpingTo] = useState<Leaf | null>(null);
    const [jumpedFrom, setJumpedFrom] = useState<number | null>(null);
    const measurerRef = useRef<HTMLDivElement>(null);
    const stripRef = useRef<HTMLDivElement>(null);
    // The section whose carousel was just stepped, until its pages are re-cut.
    const steppedSection = useRef<number | null>(null);

    const leaves = buildLeaves(sections.map((_, section) => pageCounts[section] ?? 1));
    const current = leafIndex(leaves, position);
    const isOpen = current >= 0;

    // There is nothing before the cover.
    const canGo = (step: Step) => step === 1 || isOpen;

    // Stepping from the previous value, so two quick taps turn two pages.
    const turnPage = (step: Step) =>
        setPosition(previous => turn(leaves, previous, step));

    const { slide, finish, handlers } = usePageSlide(stripRef, canGo, turnPage);

    const go = (step: Step) => {
        if (!canGo(step)) return;
        if (slides) slide(step, () => turnPage(step));
        else turnPage(step);
    };

    // From the index to the first page of a section.
    const jumpTo = (section: number) => {
        const target = { entry: section, page: 0 };
        if (!slides) {
            setJumpedFrom(current);
            setPosition(target);
            return;
        }
        // On screen before the slide starts, so it comes in alongside.
        flushSync(() => setJumpingTo(target));
        slide(1, () => {
            setPosition(target);
            setJumpingTo(null);
        });
    };

    const galleryFor = (
        section: number,
        id: string,
        measuring: boolean
    ): PagedGallery => {
        return {
            index: imageIndexes[id] ?? 0,
            setIndex: update => {
                steppedSection.current = section;
                setImageIndexes(all => ({ ...all, [id]: update(all[id] ?? 0) }));
            },
            maxHeight: MAX_IMAGE_HEIGHT,
            measuring,
        };
    };

    const printSection = (section: number, page: number, measuring = false) => {
        const entry = sections[section];
        return (
            <PageColumns page={page} measuring={measuring}>
                {entry === "index" ? (
                    <BookIndex
                        chapters={entries.map(({ id, name }, chapter) => ({
                            id,
                            name,
                            // The index is the section before the first entry.
                            page: leafIndex(leaves, { entry: chapter + 1, page: 0 }) + 1,
                        }))}
                        onPick={chapter => jumpTo(chapter + 1)}
                    />
                ) : (
                    <>
                        <PageHeading>{entry.name}</PageHeading>
                        <ProseWithImages
                            content={entry.content}
                            images={entry.images}
                            paged={galleryFor(section, entry.id, measuring)}
                        />
                    </>
                )}
            </PageColumns>
        );
    };

    // One page as it is bound in the book; -1 is the cover.
    const printLeaf = (index: number) =>
        index < 0 ? (
            <Cover swipes={slides} />
        ) : (
            <PageSheet number={index + 1}>
                {printSection(leaves[index].entry, leaves[index].page)}
            </PageSheet>
        );

    // Counts the columns each section spills into: when the page changes size,
    // when the fonts arrive, and when a carousel shows a picture of another
    // shape. A new observer always reports once, which covers the last.
    useEffect(() => {
        const measurer = measurerRef.current;
        if (measurer == null) return;

        const measure = () => {
            const columns = [...measurer.querySelectorAll("[data-columns]")];
            setPageCounts(
                columns.map(({ scrollWidth, clientWidth }) =>
                    Math.round(
                        (scrollWidth + COLUMN_GAP) / (clientWidth + COLUMN_GAP)
                    )
                )
            );

            // A picture of another shape may land on another page. The reader
            // goes with it rather than losing what they asked to see.
            const entry = steppedSection.current;
            steppedSection.current = null;
            const figure = entry != null && columns[entry]?.querySelector("figure");
            if (entry == null || !figure) return;
            const { left, width } = columns[entry].getBoundingClientRect();
            const page = Math.floor(
                (figure.getBoundingClientRect().left - left + 1) /
                    (width + COLUMN_GAP)
            );
            setPosition(previous =>
                previous?.entry === entry ? { entry, page } : previous
            );
        };

        const observer = new ResizeObserver(measure);
        observer.observe(measurer);
        document.fonts.ready.then(measure);
        return () => observer.disconnect();
    }, [published, imageIndexes]);

    const onKeyDown = useEffectEvent((event: KeyboardEvent) => {
        // Alt+arrow belongs to the browser's history.
        if (event.altKey || event.ctrlKey || event.metaKey) return;
        if (event.key === "ArrowRight") go(1);
        if (event.key === "ArrowLeft") go(-1);
    });

    useEffect(() => {
        const listener = (event: KeyboardEvent) => onKeyDown(event);
        window.addEventListener("keydown", listener);
        return () => window.removeEventListener("keydown", listener);
    }, []);

    const onBookClick = (event: MouseEvent<HTMLDivElement>) => {
        // The carousel's arrows and dots are on the page, but do not turn it.
        if ((event.target as Element).closest("figure button")) return;
        go(1);
    };

    const leafKey = (index: number) =>
        index < 0
            ? "cover"
            : `${sectionKey(sections[leaves[index].entry])}:${leaves[index].page}`;

    // The pages side by side while sliding: the one before, the one on screen and
    // the one after, which past the last page is the cover again.
    const after = leafIndex(leaves, jumpingTo ?? turn(leaves, position, 1));
    const strip = [
        ...(isOpen ? [{ index: current - 1, slot: -1 }] : []),
        { index: current, slot: 0 },
        { index: after, slot: 1 },
    ];

    return (
        <>
            <div
                onClick={onBookClick}
                {...(slides ? handlers : undefined)}
                className={cn(
                    "relative shrink-0 cursor-pointer perspective-[2200px]",
                    // Sideways drags are the book's; the browser keeps scrolling
                    // and zooming.
                    slides &&
                        "[touch-action:pan-y_pinch-zoom] **:[touch-action:pan-y_pinch-zoom]"
                )}
                style={BOOK_SIZE}
            >
                {/* The back board and the block of pages under the open one. */}
                <div
                    aria-hidden
                    className="absolute -inset-y-1.5 -right-2 left-0 rounded-r-lg bg-[#0b1c3a] shadow-[0_25px_60px_rgba(0,0,0,0.65)] ring-1 ring-gold/40"
                />
                <div
                    aria-hidden
                    className="absolute inset-y-0 -right-1 left-0 rounded-r-md bg-[repeating-linear-gradient(90deg,#b8935c_0_1px,#e2c591_1px_2px)]"
                />

                {/* Never seen: every section at page size, to be counted. It also
                    puts the whole text in the HTML for search engines. */}
                <div
                    ref={measurerRef}
                    aria-hidden
                    inert
                    className="invisible absolute inset-0 overflow-hidden"
                >
                    {sections.map((entry, section) => (
                        <div key={sectionKey(entry)} className="absolute inset-0">
                            <PageSheet>{printSection(section, 0, true)}</PageSheet>
                        </div>
                    ))}
                </div>

                {slides ? (
                    <div className="absolute inset-0 overflow-clip rounded-r-md bg-[#3d2a10]">
                        <div ref={stripRef} className="absolute inset-0 will-change-transform">
                            {strip.map(({ index, slot }) => (
                                <div
                                    // A one-page book has its cover on both sides.
                                    key={index < 0 && slot === 1 ? "cover-after" : leafKey(index)}
                                    inert={slot !== 0}
                                    className="absolute inset-0"
                                    style={{
                                        left: `calc(${slot} * (100% + ${SLIDE_GAP}px))`,
                                        width: "100%",
                                    }}
                                >
                                    {printLeaf(index)}
                                </div>
                            ))}
                        </div>
                    </div>
                ) : (
                    <>
                        {leaves.map((_, index) => {
                            // The open page, the one under it, the two that may
                            // still be turning, and the index a jump left from.
                            const isNear = index >= current - 2 && index <= current + 1;
                            if (!isNear && index !== jumpedFrom) return null;

                            return (
                                <TurningLeaf
                                    key={leafKey(index)}
                                    turned={index < current}
                                    isCurrent={index === current}
                                    zIndex={leaves.length - index}
                                    back={<div className="size-full bg-[#d8b983]" />}
                                >
                                    {printLeaf(index)}
                                </TurningLeaf>
                            );
                        })}

                        <TurningLeaf
                            turned={isOpen}
                            isCurrent={!isOpen}
                            zIndex={leaves.length + 1}
                            back={<div className="size-full bg-[#0b1c3a]" />}
                        >
                            {printLeaf(-1)}
                        </TurningLeaf>
                    </>
                )}
            </div>

            <div
                // A quick second press does not wait for the first slide.
                onPointerDown={finish}
                className={cn(
                    "flex items-center gap-3 text-sm tracking-widest text-ink-meta transition-opacity duration-500",
                    !isOpen && "invisible opacity-0"
                )}
            >
                <TurnButton label="Página anterior" onClick={() => go(-1)}>
                    <ChevronLeft className="size-5" />
                </TurnButton>
                <p aria-live="polite" className="min-w-24 text-center">
                    <span className="sr-only">Página </span>
                    {current + 1} de {leaves.length}
                </p>
                <TurnButton label="Página siguiente" onClick={() => go(1)}>
                    <ChevronRight className="size-5" />
                </TurnButton>
            </div>
        </>
    );
}

// One sheet hinged on the spine. Turned, it swings over to the left and fades.
function TurningLeaf({
    turned,
    isCurrent,
    zIndex,
    back,
    children,
}: {
    turned: boolean;
    isCurrent: boolean;
    zIndex: number;
    back: ReactNode;
    children: ReactNode;
}) {
    // The fade sits on the faces: on the sheet itself it would flatten the 3D.
    const face = cn(
        "absolute inset-0 overflow-hidden rounded-r-md backface-hidden transition-opacity duration-300 motion-reduce:transition-none",
        turned ? "opacity-0 delay-500" : "opacity-100"
    );

    return (
        <div
            inert={!isCurrent}
            className={cn(
                "absolute inset-0 origin-left transition-transform duration-800 ease-in-out transform-3d motion-reduce:transition-none",
                turned && "pointer-events-none -rotate-y-180"
            )}
            style={{ zIndex }}
        >
            <div className={face}>{children}</div>
            <div aria-hidden className={cn(face, "rotate-y-180")}>
                {back}
            </div>
        </div>
    );
}

// The parchment: its margins, its ruled border and the shadow of the spine.
function PageSheet({
    number,
    children,
}: {
    number?: number;
    children: ReactNode;
}) {
    return (
        <div
            className="relative size-full bg-[#e6cb98] bg-[radial-gradient(ellipse_at_55%_45%,#f1ddb3_0%,#e6cb98_60%,#cda76b_100%)] px-7 pt-8 pb-11 sm:px-10 sm:pt-10 sm:pb-13"
            style={PARCHMENT_INK}
        >
            <div
                aria-hidden
                className="pointer-events-none absolute inset-3 border border-[#1c2f55]/45 outline-1 outline-offset-3 outline-[#1c2f55]/20 sm:inset-4"
            />
            <div
                aria-hidden
                className="pointer-events-none absolute inset-y-0 left-0 w-10 bg-linear-to-r from-[#5b3d17]/45 to-transparent"
            />
            <div className="relative size-full overflow-hidden">{children}</div>
            {number != null && (
                <p
                    aria-hidden
                    className="absolute inset-x-0 bottom-5 text-center text-xs text-[#1c2f55] sm:bottom-6"
                >
                    {number}
                </p>
            )}
        </div>
    );
}

// A section set in columns exactly one page wide, slid along to the page asked
// for. A column width wider than any screen always resolves to one per page.
function PageColumns({
    page,
    measuring,
    children,
}: {
    page: number;
    measuring: boolean;
    children: ReactNode;
}) {
    return (
        <div
            data-columns={measuring ? "" : undefined}
            className="size-full wrap-break-word hyphens-auto [&_[aria-current=false]]:bg-[#1c2f55]/30 [&_[aria-current=true]]:bg-[#1c2f55]"
            style={{
                columnWidth: "100vw",
                columnGap: COLUMN_GAP,
                columnFill: "auto",
                transform: `translateX(calc(${-page} * (100% + ${COLUMN_GAP}px)))`,
            }}
        >
            {children}
        </div>
    );
}

function PageHeading({ children }: { children: ReactNode }) {
    return (
        <h2
            className={`${cinzel.className} mb-4 break-inside-avoid break-after-avoid border-y-3 border-double border-[#1c2f55]/60 py-2 text-center text-xl leading-tight font-semibold tracking-wide text-[#1c2f55] sm:text-2xl`}
        >
            {children}
        </h2>
    );
}

// The list of what is in the book, each line leading to its first page.
function BookIndex({
    chapters,
    onPick,
}: {
    chapters: { id: string; name: string; page: number }[];
    onPick: (chapter: number) => void;
}) {
    return (
        <>
            <PageHeading>Índice</PageHeading>
            <ol>
                {chapters.map(({ id, name, page }, chapter) => (
                    <li key={id} className="break-inside-avoid">
                        <button
                            type="button"
                            onClick={event => {
                                // The page itself would turn as well.
                                event.stopPropagation();
                                onPick(chapter);
                            }}
                            className="flex min-h-11 w-full cursor-pointer items-end gap-2 py-2 text-left text-base leading-snug text-ink-body transition-colors hover:text-[#1c2f55] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#1c2f55]"
                        >
                            <span className="min-w-0 underline decoration-[#1c2f55]/40 underline-offset-4">
                                {name}
                            </span>
                            <span
                                aria-hidden
                                className="mb-1.5 min-w-4 flex-1 border-b-2 border-dotted border-[#1c2f55]/40"
                            />
                            <span className="w-7 shrink-0 text-right tabular-nums">
                                <span className="sr-only">página </span>
                                {page}
                            </span>
                        </button>
                    </li>
                ))}
            </ol>
        </>
    );
}

// The front board, bound like the navy books on the salon's table.
function Cover({ swipes }: { swipes: boolean }) {
    return (
        <button
            type="button"
            aria-label="Abrir el Grimorio de Nalu"
            className="relative flex size-full cursor-pointer flex-col items-center justify-center gap-6 bg-[#0b1c3a] bg-[radial-gradient(ellipse_at_50%_40%,#1b3a70_0%,#0f2549_55%,#081428_100%)] p-10 text-center focus-visible:outline-2 focus-visible:-outline-offset-8 focus-visible:outline-gold"
        >
            <span
                aria-hidden
                className="absolute inset-y-0 left-0 w-8 border-r border-gold/40 bg-linear-to-r from-black/50 to-black/10"
            />
            <span
                aria-hidden
                className="absolute inset-y-5 right-5 left-12 border-2 border-gold/70 outline-1 outline-offset-4 outline-gold/30"
            />
            <span className="relative ml-7 flex flex-col items-center gap-6">
                <Image
                    src="/nalu_logo.png"
                    alt=""
                    width={160}
                    height={160}
                    loading="eager"
                    className="size-32 sm:size-40"
                />
                <span className="text-3xl leading-tight tracking-widest text-gold sm:text-4xl">
                    Grimorio
                    <span className="block text-xl sm:text-2xl">de Nalu</span>
                </span>
                <span className="text-sm tracking-widest text-ink-meta">
                    <span className="pointer-coarse:hidden">Haz clic para abrir</span>
                    <span className="hidden pointer-coarse:inline">
                        {swipes ? "Desliza o toca para abrir" : "Toca para abrir"}
                    </span>
                </span>
            </span>
        </button>
    );
}

function TurnButton({
    label,
    onClick,
    children,
}: {
    label: string;
    onClick: () => void;
    children: ReactNode;
}) {
    return (
        <button
            type="button"
            aria-label={label}
            onClick={onClick}
            className="cursor-pointer rounded-full border border-gold/50 bg-[#0a1628]/80 p-2 text-gold transition-colors hover:bg-gold hover:text-[#0a1628] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
        >
            {children}
        </button>
    );
}
