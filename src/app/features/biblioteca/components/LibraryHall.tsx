"use client";

import { useState, type CSSProperties, type ReactNode } from "react";
import { ChevronRightIcon, ExternalLinkIcon, ListIcon, Rotate3dIcon } from "lucide-react";
import { Hall, Hint, Stop } from "@/components/hall/Hall";
import { HALL_PILL } from "@/components/hall/HallBackLink";
import { useHallWalk } from "@/components/hall/useHallWalk";
import { WelcomeVideo } from "@/components/hall/WelcomeVideo";
import { ProseWithImages } from "@/components/prose/ProseWithImages";
import { cn } from "@/lib/utils";
import { Book, type Libro } from "./Book";
import { Catalogue } from "./Catalogue";
import { IndexCard } from "./IndexCard";

const HALL = {
    // The video is 576x1024 and stands the full height of the hall; a screen
    // narrower than that crops its sides.
    "--video-w": "min(100cqw, 56.25cqh)",
    "--list-w": "min(100cqw, 46rem)",
    "--bay-w": "min(100cqw, max(46rem, 150cqh))",
    // Where the wall ends and the floor begins, in the video and here.
    "--floor": "63.5%",
} as CSSProperties;

// The stops before the first book: the video and the catalogue.
const CATALOGUE = 1;
const FIRST_BOOK = 2;

// Room at either side of a stop for the arrows at the edges of the screen, less
// what the stop already leaves free. On a phone held sideways the one on the
// right stands further in (see Hall).
const RIGHT = "[--right:6.5rem] [@media(max-height:500px)]:[--right:9.5rem]";
const LIST_SIDES = `${RIGHT} wide-hall:left-[max(1rem,calc(4.5rem-(100cqw-var(--list-w))/2))] wide-hall:right-[max(1rem,calc(var(--right)-(100cqw-var(--list-w))/2))]`;
const BAY_RIGHT = `${RIGHT} wide-hall:right-[max(2rem,calc(var(--right)-(100cqw-var(--bay-w))/2))]`;
const BAY_LEFT = "wide-hall:left-[max(1rem,calc(4rem-(100cqw-var(--bay-w))/2))]";

// The Biblioteca: the video, then the catalogue, then every book with its review,
// one stop each. `libros` come in alphabetical order.
//
// On an upright screen the review is under the book, on the front of the desk it
// stands on; on a wide one, beside it.
export function LibraryHall({ libros }: { libros: Libro[] }) {
    const walk = useHallWalk();
    const [hasTurned, setHasTurned] = useState(false);
    const last = FIRST_BOOK + libros.length - 1;

    return (
        <>
            <Hall
                walk={walk}
                last={last}
                label="Sala de la biblioteca"
                style={HALL}
                // Clear of what there is to read: beside the catalogue's heading,
                // and then beside the books.
                arrowClassName={cn(
                    "wide-hall:top-1/2",
                    walk.at === 0 && "top-[61%]",
                    walk.at === CATALOGUE && "top-27",
                    walk.at >= FIRST_BOOK && "top-[27%]"
                )}
            >
                <Wall />

                <div className="relative flex w-[calc((100cqw-var(--video-w))/2)] shrink-0 items-center justify-center">
                    <p
                        aria-hidden
                        className="relative hidden -translate-y-[14cqh] rounded-sm border border-[#8a5a35] bg-[linear-gradient(170deg,#4d2e18,#2c180c)] px-8 py-6 text-center text-[#e2bd78] uppercase shadow-[0_12px_30px_rgba(0,0,0,0.7),inset_0_0_0_5px_#2c180c,inset_0_0_0_6px_#a87c42] [text-shadow:0_2px_2px_rgba(0,0,0,0.8)] lg:block"
                    >
                        <span className="block text-2xl tracking-[0.2em]">Biblioteca</span>
                        <span className="block text-base tracking-[0.2em]">de</span>
                        <span className="block text-5xl font-semibold tracking-[0.08em]">Nalu</span>
                    </p>
                </div>

                <Stop width="var(--video-w)">
                    <WelcomeVideo
                        video="/library/video_1.mp4"
                        still="/library/video_1.webp"
                        label="El bibliotecario da la bienvenida"
                        isCurrent={walk.at === 0}
                    />
                    <Post className="max-sm:hidden" />
                    <Hint Icon={ChevronRightIcon}>Desliza para ver los libros</Hint>
                </Stop>

                <Stop width="var(--list-w)">
                    <Post />
                    <div
                        inert={walk.at !== CATALOGUE}
                        className={cn(
                            "absolute inset-x-3 top-17 bottom-11 z-10 flex flex-col wide-hall:top-[max(3.75rem,9%)]",
                            LIST_SIDES
                        )}
                    >
                        <Catalogue
                            libros={libros}
                            onChoose={index => walk.goTo(FIRST_BOOK + index)}
                            className="max-h-full"
                        />
                    </div>
                </Stop>

                {libros.map((libro, index) => {
                    const away = Math.abs(walk.at - FIRST_BOOK - index);
                    return (
                        <Stop key={libro.id} width="var(--bay-w)">
                            <Desk isFirst={index === 0} />
                            <div inert={away > 0} className="absolute inset-0">
                                <div
                                    className={cn(
                                        "absolute inset-x-0 top-0 flex h-[47%] items-end justify-center",
                                        "[--max-h:calc(47cqh-5.25rem)] [--max-w:min(24rem,100cqw-9.5rem)]",
                                        "wide-hall:right-auto wide-hall:h-[84%] wide-hall:w-[38%]",
                                        "wide-hall:[--max-h:min(66cqh,84cqh-5rem)] wide-hall:[--max-w:calc(var(--bay-w)*0.29)]",
                                        BAY_LEFT
                                    )}
                                >
                                    <Lamplight />
                                    <Book
                                        libro={libro}
                                        isCurrent={away === 0}
                                        isNear={away <= 2}
                                        onTurned={() => setHasTurned(true)}
                                    />
                                    {!hasTurned && (
                                        <Hint
                                            Icon={Rotate3dIcon}
                                            className="top-[calc(100%+0.9rem)] whitespace-nowrap [@media(max-height:620px)_and_(orientation:portrait)]:hidden wide-hall:top-[calc(100%+5cqh)]"
                                        >
                                            Arrastra el libro para girarlo
                                        </Hint>
                                    )}
                                </div>
                                <div
                                    className={cn(
                                        // The right is left to the round buttons
                                        // in the corner of the screen, and the foot
                                        // to its small print. Over the shade there.
                                        "absolute top-[53%] right-21 bottom-11 left-3 z-10 flex flex-col sm:inset-x-24 [@media(max-height:620px)_and_(orientation:portrait)]:top-[50%]",
                                        "wide-hall:top-[10%] wide-hall:bottom-[14%] wide-hall:left-[46%] wide-hall:justify-center",
                                        BAY_RIGHT
                                    )}
                                >
                                    {libro.amazonUrl != null && (
                                        <AmazonTab href={libro.amazonUrl} />
                                    )}
                                    <IndexCard
                                        heading={
                                            <>
                                                <h2 className="text-xl leading-tight font-semibold tracking-wide text-balance wrap-break-word sm:text-3xl [@media(max-height:500px)]:text-xl">
                                                    {libro.title}
                                                </h2>
                                                <p className="mt-1 font-sans text-sm tracking-normal wrap-break-word text-ink-meta sm:text-base">
                                                    {libro.author}
                                                </p>
                                            </>
                                        }
                                    >
                                        <ProseWithImages
                                            content={libro.description}
                                            images={[]}
                                        />
                                    </IndexCard>
                                </div>
                            </div>
                        </Stop>
                    );
                })}

                <div
                    className="relative shrink-0"
                    style={{
                        width: `calc((100cqw - var(${libros.length > 0 ? "--bay-w" : "--list-w"})) / 2)`,
                    }}
                >
                    {libros.length > 0 && <Desk />}
                </div>
            </Hall>

            {/* The way back to the catalogue, however far along. */}
            <button
                type="button"
                onClick={() => walk.goTo(CATALOGUE)}
                tabIndex={walk.at < FIRST_BOOK ? -1 : 0}
                aria-hidden={walk.at < FIRST_BOOK}
                aria-label="Volver al catálogo"
                className={cn(
                    HALL_PILL,
                    "right-3 cursor-pointer transition-[opacity,color,border-color] duration-300",
                    walk.at < FIRST_BOOK && "pointer-events-none opacity-0"
                )}
            >
                <ListIcon aria-hidden className="size-5 text-gold" />
                <span className="max-[359px]:hidden">Lista</span>
            </button>
        </>
    );
}

// Where to buy the book: the tab standing up from its card. In a tab of its own,
// so that the visitor does not lose their place.
function AmazonTab({ href }: { href: string }) {
    return (
        <a
            href={href}
            target="_blank"
            rel="noopener"
            className="ml-3 flex min-h-10 shrink-0 items-center gap-2 self-start rounded-t-lg bg-gold px-3.5 font-sans text-sm font-semibold tracking-normal text-[#0a1628] shadow-[0_-3px_10px_rgba(0,0,0,0.35)] transition-colors hover:bg-gold-bright focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none sm:ml-5"
        >
            Ver libro en Amazon
            <ExternalLinkIcon aria-hidden className="size-4" />
            <span className="sr-only">(se abre en otra pestaña)</span>
        </a>
    );
}

// Wood seen close, for the desk and the floor.
const GRAIN = `url("data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="200"><filter id="g"><feTurbulence type="fractalNoise" baseFrequency="0.006 0.11" numOctaves="4" stitchTiles="stitch"/><feColorMatrix type="saturate" values="0"/></filter><rect width="600" height="200" filter="url(#g)"/></svg>`
)}")`;

function Grain({ children }: { children?: ReactNode }) {
    return (
        <span
            className="absolute inset-0 opacity-45 mix-blend-overlay"
            style={{ backgroundImage: GRAIN }}
        >
            {children}
        </span>
    );
}

// The room itself, running behind everything from end to end: bookcases in low
// light and a floor of dark boards, in the colours of the video's.
function Wall() {
    return (
        <div aria-hidden className="absolute inset-0">
            <div className="absolute inset-x-0 top-0 h-(--floor) bg-[url(/library/shelves.webp)] bg-[length:auto_100%] bg-repeat-x" />
            <div className="absolute inset-x-0 top-0 h-(--floor) bg-[linear-gradient(180deg,rgba(15,7,2,0.55),rgba(15,7,2,0.25)_40%,rgba(15,7,2,0.45))]" />
            <div className="absolute inset-x-0 top-(--floor) bottom-0 bg-[linear-gradient(180deg,#24140b,#4a2d1c_12%,#65412a_45%,#76503a)]">
                <Grain />
                <div className="absolute inset-0 bg-[linear-gradient(180deg,transparent_12%,#1c0e06_12%_12.7%,transparent_12.7%_27%,#1c0e06_27%_27.8%,transparent_27.8%_46%,#1c0e06_46%_47%,transparent_47%_70%,#1c0e06_70%_71.2%,transparent_71.2%)] opacity-50" />
            </div>
        </div>
    );
}

// The upright where the video meets the bookcases; it covers the seam.
function Post({ className }: { className?: string }) {
    return (
        <span
            aria-hidden
            className={cn(
                "pointer-events-none absolute top-0 left-0 z-10 h-[calc(var(--floor)+0.5%)] w-[clamp(1rem,4cqmin,2rem)] -translate-x-1/2 bg-[linear-gradient(90deg,#1c0e07,#5e3a20_25%,#6d4526_45%,#3f2513_75%,#160a04)] shadow-[0_0_16px_4px_rgba(0,0,0,0.6)]",
                className
            )}
        />
    );
}

// What the books stand on: its top, seen a little from above, and its front.
function Desk({ isFirst = false }: { isFirst?: boolean }) {
    return (
        <div
            aria-hidden
            className={cn(
                "pointer-events-none absolute top-[43%] right-0 bottom-0 wide-hall:top-[79%]",
                "left-0",
                isFirst && "wide-hall:left-[1.5%] wide-hall:shadow-[-12px_0_18px_rgba(0,0,0,0.45)]"
            )}
        >
            <div className="absolute inset-x-0 -top-6 h-6 bg-linear-to-t from-black/50 to-transparent" />
            <div className="absolute inset-x-0 top-0 h-[7cqh] bg-[linear-gradient(180deg,#3d2212,#6d4325_40%,#8f5e36)]">
                <Grain />
            </div>
            <div className="absolute inset-x-0 top-[7cqh] h-[1.6cqh] bg-[linear-gradient(180deg,#c08a55,#7a4c2a_35%,#2c170b)]" />
            <div className="absolute inset-x-0 top-[8.6cqh] bottom-0 bg-[linear-gradient(180deg,#1f1008,#4a2b18_12%,#3a2112)]">
                <Grain />
            </div>
        </div>
    );
}

// The warm light over each book, on the shelves behind it.
function Lamplight() {
    return (
        <span
            aria-hidden
            className="pointer-events-none absolute inset-x-[4%] -bottom-[8%] top-[6%] bg-[radial-gradient(closest-side,rgba(255,196,112,0.6),rgba(255,170,80,0.24)_55%,transparent)]"
        />
    );
}
