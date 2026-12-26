"use client";

import { useState } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight, LoaderCircle } from "lucide-react";
import { galleryNeighbourIndexes } from "./galleryNeighbours";

export type GalleryImage = {
    id: string;
    url: string;
    caption: string | null;
    // The picture's own pixels, where they were recorded at upload.
    width?: number | null;
    height?: number | null;
};

// Every image is drawn at the same size, quality and breakpoints,
// and that has to stay true of the invisible copies used to fetch ahead as well
// as the one on screen. The browser picks which entry of `srcSet` to download
// from `sizes`, not from how big the element happens to be, so a hidden image
// carrying these same values asks for the very same URL the visible one will
// ask for a moment later — which is the whole point, since a fetch of a
// different width would warm nothing.
const IMAGE_SIZES = "(max-width: 768px) 100vw, 40vw";
const IMAGE_WIDTH = 1200;
const IMAGE_HEIGHT = 900;

// Set when the gallery sits in text being cut into pages of a fixed height. The
// same gallery is then drawn several times over — once per page, and once more
// to measure — so which picture is showing is held by the book, not in here.
export type PagedGallery = {
    index: number;
    setIndex: (update: (current: number) => number) => void;
    // The tallest a picture may be drawn, as a CSS length.
    maxHeight: string;
    // Takes up the same room without fetching a picture.
    measuring: boolean;
};

// The picture that sits inside a piece of writing — a text lesson or an
// announcement — with its own caption underneath and arrows to move between
// pictures when there is more than one.
//
// A client component only because of the arrows: which image is showing is
// browser state and nothing else on the page depends on it. A single image never
// changes what it shows, but it renders through here anyway so the frame, the
// sizing and the caption are defined once instead of twice.
//
// It floats left on wide screens so the text wraps around it, and drops to a
// full-width block on narrow ones — a floated image in a column that narrow
// leaves text in unreadable slivers beside it.
export function ImageGallery({
    images,
    paged,
}: {
    images: GalleryImage[];
    paged?: PagedGallery;
}) {
    const [ownIndex, setOwnIndex] = useState(0);
    const index = paged?.index ?? ownIndex;
    const setIndex = paged?.setIndex ?? setOwnIndex;
    // Which images have arrived and been decoded, held by URL rather than by
    // position. An image the reader has already been shown stays marked when
    // they come back round to it, so the spinner appears once per image at
    // most and never on a second pass through the gallery.
    const [loaded, setLoaded] = useState<ReadonlySet<string>>(new Set());

    if (images.length === 0) return null;

    // Wrapping with the remainder rather than clamping at the ends, so the
    // arrows never present themselves as available and then do nothing — and
    // so the last image is one step from the first however long the gallery
    // gets.
    const total = images.length;
    const image = images[index];

    // Stepping from the previous value rather than from the `index` this render
    // closed over. Two clicks landing in one batch both read the same stale
    // `index` otherwise, and the second one silently undoes the first — an
    // impatient double-tap on the arrow moving the gallery one image, or none.
    const go = (step: number) =>
        setIndex(current => (current + step + total) % total);

    const markLoaded = (url: string) =>
        setLoaded(current => new Set(current).add(url));

    // The picture on screen is the previous one until the new bytes arrive: a
    // browser handed a new address on an existing image goes on painting what
    // it already has, and there is no placeholder underneath to give it away.
    // Without this flag a click looks like it did nothing at all.
    const isLoading = !loaded.has(image.url);

    const drawsImages = !paged?.measuring;

    // Paged, the frame is given the picture's shape instead of taking it on
    // load. 4:3 stands in for a picture whose size was never recorded.
    const hasSize = image.width != null && image.height != null;
    const ratio = hasSize ? image.width! / image.height! : 4 / 3;

    return (
        // Paged, it floats at every width: a picture that does not fit moves to
        // the next page and the text fills the space it left.
        <figure
            className={`mb-4 w-full break-inside-avoid md:float-left md:mr-6 md:w-2/5 ${
                paged ? "float-left" : ""
            }`}
        >
            <div
                className="relative mx-auto"
                style={
                    paged && {
                        width: `min(100%, ${paged.maxHeight} * ${ratio})`,
                    }
                }
            >
                {/* The frame takes its shape from the picture instead of the
                    other way round. There is no fixed ratio and no `fill` here:
                    the image is a normal block at the full width of the figure
                    with its height left to `auto`, so it keeps its own
                    proportions and the bordered box, having nothing else in it,
                    ends up exactly the same shape. A square illustration gets a
                    square frame, a tall one a tall frame, and neither is
                    cropped or padded out with empty margins to reach a shape it
                    never had.

                    `block` matters: an inline image sits on the text baseline
                    and leaves a few pixels of descender gap beneath it, which
                    would show up as precisely the sliver of dead space this is
                    meant to remove.

                    `width`/`height` are required for a remote src and are only
                    a ratio — Next.js reserves space with them until the real
                    image arrives, after which the natural proportions win. 4:3
                    keeps that reservation close to the old layout. */}
                <div
                    className="relative overflow-hidden rounded-xl border border-gold/40 bg-[#0a1628]/70"
                    style={paged && { aspectRatio: ratio }}
                >
                    {drawsImages && (
                        <Image
                            src={image.url}
                            alt={image.caption ?? ""}
                            width={IMAGE_WIDTH}
                            height={IMAGE_HEIGHT}
                            className={`block w-full transition-opacity duration-200 ${
                                paged ? "h-full" : "h-auto"
                            } ${
                                // Cover cannot crop a frame of the same shape,
                                // and leaves no hairline where they round apart.
                                hasSize ? "object-cover" : "object-contain"
                            } ${isLoading ? "opacity-40" : "opacity-100"}`}
                            sizes={IMAGE_SIZES}
                            onLoad={() => markLoaded(image.url)}
                        />
                    )}

                    {/* Fading the stale picture back and turning a ring over it
                        is the honest reading of the state: something is coming,
                        what you are looking at is not it yet. Dimming rather
                        than blanking keeps the frame the size it already is, so
                        the lesson text wrapped around the figure does not
                        reflow on every step through the gallery. */}
                    {isLoading && (
                        <div className="absolute inset-0 flex items-center justify-center">
                            <LoaderCircle className="size-8 animate-spin text-gold/80" />
                        </div>
                    )}
                </div>

                {/* The next image and the previous one, fetched now and drawn
                    nowhere. This is what makes the arrows feel immediate: by the
                    time the reader clicks, the picture is already in the
                    browser's cache and swapping to it costs nothing.

                    Invisible by way of a transparent one-pixel box rather than
                    `display:none`, which browsers are entitled to treat as a
                    reason not to bother fetching at all, and `eager` because the
                    default is to defer anything this far out of view — the two
                    settings that would each, on their own, quietly turn this
                    into no preloading whatsoever.

                    They report their own arrival too, so an image fetched ahead
                    is already marked by the time it is asked for and shows no
                    spinner at all. */}
                {drawsImages && galleryNeighbourIndexes(index, total).map(neighbourIndex => {
                    const neighbour = images[neighbourIndex];

                    return (
                        <Image
                            key={neighbour.id}
                            src={neighbour.url}
                            alt=""
                            aria-hidden
                            width={IMAGE_WIDTH}
                            height={IMAGE_HEIGHT}
                            sizes={IMAGE_SIZES}
                            loading="eager"
                            className="pointer-events-none absolute size-px opacity-0"
                            onLoad={() => markLoaded(neighbour.url)}
                        />
                    );
                })}

                {total > 1 && (
                    <>
                        <GalleryArrow
                            direction="previous"
                            onClick={() => go(-1)}
                        />
                        <GalleryArrow direction="next" onClick={() => go(1)} />
                    </>
                )}
            </div>

            {/* Each image carries its own caption, so it lives with the image
                rather than under the whole gallery — and the space collapses
                entirely for images that have none. */}
            {image.caption && (
                <figcaption className="mt-2 text-center text-sm text-ink-body">
                    {image.caption}
                </figcaption>
            )}

            {total > 1 && (
                // `flex-wrap` because the number of dots is the number of
                // images, which is now unbounded — a long gallery spills onto a
                // second row instead of pushing the figure wider than its
                // column.
                <div className="mt-2 flex flex-wrap justify-center gap-1.5">
                    {images.map((dot, dotIndex) => (
                        <button
                            key={dot.id}
                            type="button"
                            onClick={() => setIndex(() => dotIndex)}
                            aria-label={`Imagen ${dotIndex + 1} de ${total}`}
                            aria-current={dotIndex === index}
                            className={`size-1.5 cursor-pointer rounded-full transition-colors ${
                                dotIndex === index
                                    ? "bg-gold"
                                    : "bg-gold/30 hover:bg-gold/60"
                            }`}
                        />
                    ))}
                </div>
            )}
        </figure>
    );
}

// One of the two overlaid arrows. Sitting on top of the image rather than beside
// it keeps the figure the same width whether or not there is anything to switch
// between, so a one-image lesson and a twenty-image one lay out identically.
function GalleryArrow({
    direction,
    onClick,
}: {
    direction: "previous" | "next";
    onClick: () => void;
}) {
    const isPrevious = direction === "previous";
    const Icon = isPrevious ? ChevronLeft : ChevronRight;

    return (
        <button
            type="button"
            onClick={onClick}
            aria-label={isPrevious ? "Imagen anterior" : "Imagen siguiente"}
            className={`absolute top-1/2 -translate-y-1/2 cursor-pointer rounded-full border border-gold/50 bg-[#0a1628]/80 p-1.5 text-gold backdrop-blur-sm transition-colors hover:bg-gold hover:text-[#0a1628] ${
                isPrevious ? "left-2" : "right-2"
            }`}
        >
            <Icon className="size-4" />
        </button>
    );
}
