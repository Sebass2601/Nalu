import { cacheTag } from "next/cache";
import { inArray } from "drizzle-orm";
import type { ReactNode } from "react";
import { ScrollVideo, type ScrollScene } from "@/components/ui/ScrollVideo";
import CategoryButton from "@/components/ui/CategoryButton";
import { db } from "@/drizzle/db";
import { CategoryTable } from "@/drizzle/schema";
import { getCategoryGlobalTag } from "../db/cache/categories";

// The castle on a phone: instead of the panning painting, swipes walk through the
// approach and then one room per category, on a loop. Each room shows its
// category's description and a "Ver Cursos" button. The castle itself says what the
// school is, until the approach starts playing.

// The approach to the castle, before the rooms. Encoded with `pnpm video:encode-scroll`.
const INTRO_VIDEO = "/castle-videos/video-1.mp4";

// One room per category, in walking order. Categories are matched by id, which a
// rename in the admin does not change; the title shown is the category's
// description, read from the database. `button` is where "Ver Cursos" sits in that
// room's frame (fractions of its width and height), over the table or the floor rather than on a face.
const ROOMS = [
    // El Observatorio de los Oráculos
    { video: "/castle-videos/video-2.mp4", categoryId: "985005ee-cc3d-4307-9227-09bf83efea05", button: { x: 0.5, y: 0.74 } },
    // El Salón de las Inteligencias Mágicas
    { video: "/castle-videos/video-3.mp4", categoryId: "4fbb2ff0-e395-4ac8-bc41-45fc78a042e9", button: { x: 0.36, y: 0.78 } },
    // La Torre del Tiempo
    { video: "/castle-videos/video-4.mp4", categoryId: "910db7e6-b0f7-4148-9f03-e02dca7286d7", button: { x: 0.5, y: 0.8 } },
    // La Biblioteca de los Números
    { video: "/castle-videos/video-5.mp4", categoryId: "b006c07f-3f78-42e1-950e-1dec123ae835", button: { x: 0.5, y: 0.66 } },
    // El Reino Escondido
    { video: "/castle-videos/video-6.mp4", categoryId: "0f077991-d335-46f2-86c1-4bca3e4cea37", button: { x: 0.5, y: 0.84 } },
    // El Santuario Dracónico
    { video: "/castle-videos/video-7.mp4", categoryId: "ff461a15-0fc6-4572-bd43-89983052512d", button: { x: 0.5, y: 0.8 } },
    // La Galería de las Artes Mágicas
    { video: "/castle-videos/video-8.mp4", categoryId: "b6bb2614-39e4-43cc-9796-4e3602805e6f", button: { x: 0.5, y: 0.8 } },
];

// Where each room's title sits in its frame. The title and button are there from
// the first frame of the room's video.
const TITLE_AT = { x: 0.5, y: 0.2 };
const REVEAL_AT = 0;
// The castle's own words go as high as the navbar lets them, over the sky.
const WELCOME_AT = { x: 0.5, y: 0 };

// Each video's first frame, saved beside it by `pnpm video:encode-scroll`.
const stillOf = (video: string) => video.replace(/\.mp4$/, ".webp");

export async function CastleScrollVideo() {
    const categories = new Map(
        (await getRoomCategories(ROOMS.map(room => room.categoryId))).map(category => [category.id, category]),
    );

    const scenes: ScrollScene[] = [
        {
            src: INTRO_VIDEO,
            still: stillOf(INTRO_VIDEO),
            overlays: [
                { key: "welcome", ...WELCOME_AT, revealAt: REVEAL_AT, leavesOnPlay: true, node: <Welcome /> },
            ],
        },
        ...ROOMS.map(room => {
            const category = categories.get(room.categoryId);
            // A category deleted from the admin leaves its room as plain video.
            if (!category) return { src: room.video, still: stillOf(room.video) };
            const description = category.description?.trim();
            return {
                src: room.video,
                still: stillOf(room.video),
                overlays: [
                    ...(description
                        ? [{ key: "title", ...TITLE_AT, revealAt: REVEAL_AT, node: <SceneTitle>{description}</SceneTitle> }]
                        : []),
                    {
                        key: "cta",
                        ...room.button,
                        revealAt: REVEAL_AT,
                        scale: 1.4,
                        node: (
                            <CategoryButton href={`/categories/${category.id}`} featured>
                                Ver Cursos
                            </CategoryButton>
                        ),
                    },
                ],
            };
        }),
    ];

    return <ScrollVideo scenes={scenes} />;
}

// What the school is, over the castle. It is the page's main heading, and the only
// text in sight when the page opens, so it is also what tells a search engine what
// the page is about: without it, a page of videos looks empty to one.
function Welcome() {
    return (
        <Band>
            <h1 className={TITLE_CLASS} style={TITLE_GLOW}>
                Nalu Escuela Holística
            </h1>
            <p className="mb-2 text-sm leading-snug tracking-wide text-balance text-ink-bright">
                Escuela de Cursos Holísticos Online
            </p>
            {/* Left out on a very short phone, where it would run into the swipe hint. */}
            <p className="mx-auto mb-3 max-w-[19rem] font-sans text-sm leading-snug text-balance text-ink-body [@media(max-height:620px)]:hidden">
                Tarot, numerología, magia draconiana y más. Aprende a tu ritmo en el Reino de Nalu.
            </p>
        </Band>
    );
}

function SceneTitle({ children }: { children: string }) {
    return (
        <Band>
            <h2 className={TITLE_CLASS} style={TITLE_GLOW}>
                {children}
            </h2>
        </Band>
    );
}

const TITLE_CLASS =
    "my-2.5 text-[22px] leading-[1.25] font-semibold tracking-[0.05em] text-balance text-gold uppercase";
const TITLE_GLOW = { textShadow: "0 0 18px rgba(250,206,73,0.45)" };

// A heading band rather than a plaque: it spans the screen and fades out at both ends,
// with double gold rules above and below and the diamond-and-rule ornament of the home
// page's heading.
function Band({ children }: { children: ReactNode }) {
    return (
        <div
            className="relative w-screen px-6 py-5 text-center"
            style={{
                background:
                    "linear-gradient(90deg, transparent, rgba(10,22,40,0.92) 14%, rgba(10,22,40,0.92) 86%, transparent)",
            }}
        >
            <GoldRules className="top-0" />
            <Ornament />
            {children}
            <Ornament />
            <GoldRules className="bottom-0" />
        </div>
    );
}

// Two gold lines along an edge of the band, fading out toward the screen's sides.
function GoldRules({ className }: { className: string }) {
    const line = "absolute inset-x-0 h-px bg-linear-to-r from-transparent via-gold to-transparent";
    return (
        <span aria-hidden className={`absolute inset-x-0 h-2 ${className}`}>
            <span className={`${line} top-0`} />
            <span className={`${line} bottom-0 opacity-50`} />
        </span>
    );
}

// A short rule broken by a diamond, as under "NALU" on the home page.
function Ornament() {
    return (
        <div aria-hidden className="mx-auto flex w-40 items-center gap-3">
            <span className="h-px flex-1 bg-linear-to-r from-transparent to-gold/70" />
            <span className="size-2 rotate-45 bg-gold" />
            <span className="h-px flex-1 bg-linear-to-l from-transparent to-gold/70" />
        </div>
    );
}

// The rooms' categories, by id.
async function getRoomCategories(ids: string[]) {
    "use cache";
    cacheTag(getCategoryGlobalTag());

    return db
        .select({ id: CategoryTable.id, description: CategoryTable.description })
        .from(CategoryTable)
        .where(inArray(CategoryTable.id, ids));
}
