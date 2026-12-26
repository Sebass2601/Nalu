import type { Metadata } from "next";
import { cacheTag } from "next/cache";
import { inArray } from "drizzle-orm";
import { ScrollVideo, type ScrollScene } from "@/components/ui/ScrollVideo";
import CategoryButton from "@/components/ui/CategoryButton";
import { MobileOnly } from "@/components/ui/MobileOnly";
import { cinzel } from "@/components/ui/fonts";
import { db } from "@/drizzle/db";
import { CategoryTable } from "@/drizzle/schema";
import { getCategoryGlobalTag } from "@/app/features/categories/db/cache/categories";

// Sandbox for the scroll-driven castle videos, kept off the real pages until it is approved.
export const metadata: Metadata = {
    title: "Prueba de video",
    robots: { index: false, follow: false },
};

// The approach to the castle, before the rooms.
const INTRO_VIDEO = "/scroll-test/video-1.mp4";

// One room per category, in walking order. Categories are matched by id, which a
// rename in the admin does not change; the title shown is the category's
// description, read from the database. `button` is where "Ver Cursos" sits in that
// room's frame (fractions of its width and height), on whatever the room centres on.
const ROOMS = [
    // El Observatorio de los Oráculos
    { video: "/scroll-test/video-2.mp4", categoryId: "985005ee-cc3d-4307-9227-09bf83efea05", button: { x: 0.5, y: 0.74 } },
    // El Salón de las Inteligencias Mágicas
    { video: "/scroll-test/video-3.mp4", categoryId: "4fbb2ff0-e395-4ac8-bc41-45fc78a042e9", button: { x: 0.5, y: 0.62 } },
    // La Torre del Tiempo
    { video: "/scroll-test/video-4.mp4", categoryId: "910db7e6-b0f7-4148-9f03-e02dca7286d7", button: { x: 0.5, y: 0.8 } },
    // La Biblioteca de los Números
    { video: "/scroll-test/video-5.mp4", categoryId: "b006c07f-3f78-42e1-950e-1dec123ae835", button: { x: 0.5, y: 0.66 } },
    // El Reino Escondido
    { video: "/scroll-test/video-6.mp4", categoryId: "0f077991-d335-46f2-86c1-4bca3e4cea37", button: { x: 0.5, y: 0.72 } },
    // El Santuario Dracónico
    { video: "/scroll-test/video-7.mp4", categoryId: "ff461a15-0fc6-4572-bd43-89983052512d", button: { x: 0.5, y: 0.8 } },
    // La Galería de las Artes Mágicas
    { video: "/scroll-test/video-8.mp4", categoryId: "b6bb2614-39e4-43cc-9796-4e3602805e6f", button: { x: 0.5, y: 0.8 } },
];

// Where each room's title sits in its frame, and how far through the room's video
// the title and button appear.
const TITLE_AT = { x: 0.5, y: 0.2 };
const REVEAL_AT = 0.25;

export default async function ScrollVideoTestPage() {
    const categories = new Map(
        (await getRoomCategories(ROOMS.map(room => room.categoryId))).map(category => [category.id, category]),
    );

    const scenes: ScrollScene[] = [
        { src: INTRO_VIDEO },
        ...ROOMS.map(room => {
            const category = categories.get(room.categoryId);
            // A category deleted from the admin leaves its room as plain video.
            if (!category) return { src: room.video };
            const description = category.description?.trim();
            return {
                src: room.video,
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

    return (
        <main className={cinzel.className}>
            <MobileOnly notice={<DesktopNotice />}>
                <ScrollVideo scenes={scenes} />
            </MobileOnly>
        </main>
    );
}

// What computers, tablets and phones held sideways see instead.
function DesktopNotice() {
    return (
        <section className="flex min-h-dvh flex-col items-center justify-center gap-4 px-8 text-center">
            <h1 className="text-2xl tracking-widest text-gold uppercase">Experiencia para móviles</h1>
            <p className="max-w-md text-lg leading-relaxed tracking-wide text-ink-bright">
                Esta página está pensada para verse en un teléfono en posición vertical.
            </p>
        </section>
    );
}

// A heading band rather than a plaque: it spans the screen and fades out at both ends,
// with double gold rules above and below and the diamond-and-rule ornament of the home
// page's heading.
function SceneTitle({ children }: { children: string }) {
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
            <h2
                className="my-2.5 text-[22px] leading-[1.25] font-semibold tracking-[0.05em] text-balance text-gold uppercase"
                style={{ textShadow: "0 0 18px rgba(250,206,73,0.45)" }}
            >
                {children}
            </h2>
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
