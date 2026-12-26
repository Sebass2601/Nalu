import { initialOf } from "../lib/alphabetical";
import type { Libro } from "./Book";
import { IndexCard } from "./IndexCard";

// Every book under its initial. Pressing one goes to where it stands.
export function Catalogue({
    libros,
    onChoose,
    className,
}: {
    libros: Libro[];
    onChoose: (index: number) => void;
    className?: string;
}) {
    // `index` is the book's place among all of them, whichever letter it is under.
    const letters = new Map<string, { libro: Libro; index: number }[]>();
    libros.forEach((libro, index) => {
        const letter = initialOf(libro.title);
        letters.set(letter, [...(letters.get(letter) ?? []), { libro, index }]);
    });

    return (
        <IndexCard
            pinned
            className={className}
            heading={
                <div className="text-center">
                    <h2 className="text-2xl leading-tight font-semibold tracking-wide sm:text-3xl">
                        Catálogo
                    </h2>
                    <p className="mt-0.5 font-sans text-sm tracking-normal text-ink-meta">
                        {libros.length === 1 ? "1 libro" : `${libros.length} libros`}
                    </p>
                </div>
            }
        >
            {libros.length === 0 ? (
                <p className="py-10 text-center font-sans text-base tracking-normal text-ink-body">
                    Pronto habrá libros en estos estantes.
                </p>
            ) : (
                // Room at the end to bring the last ones clear of the round
                // buttons in the corner.
                <ul className="flex flex-col pb-36 sm:pb-4">
                    {[...letters].map(([letter, books]) => (
                        <li
                            key={letter}
                            className="flex gap-3 border-b border-[#8a6a45]/25 py-1.5 last:border-b-0"
                        >
                            <span
                                aria-hidden
                                className="w-6 shrink-0 pt-2.5 text-center text-xl leading-none font-semibold text-[#a8402f]"
                            >
                                {letter}
                            </span>
                            <ul className="min-w-0 grow">
                                {books.map(({ libro, index }) => (
                                    <li key={libro.id}>
                                        <button
                                            type="button"
                                            onClick={() => onChoose(index)}
                                            className="flex min-h-12 w-full cursor-pointer items-center gap-3 rounded-sm px-2 py-1 text-left transition-colors outline-none hover:bg-[#8a6a45]/15 focus-visible:ring-2 focus-visible:ring-[#a8402f]"
                                        >
                                            {/* The book as it looks on a shelf. */}
                                            <span
                                                aria-hidden
                                                className="h-9 w-2.5 shrink-0 rounded-[1px] shadow-[0_1px_3px_rgba(60,35,10,0.5)]"
                                                style={{
                                                    background: `linear-gradient(90deg,rgba(0,0,0,0.35),rgba(255,255,255,0.25) 45%,rgba(0,0,0,0.3)), ${libro.color}`,
                                                }}
                                            />
                                            <span className="min-w-0">
                                                <span className="block text-base leading-tight font-semibold wrap-break-word">
                                                    {libro.title}
                                                </span>
                                                <span className="block font-sans text-sm leading-snug tracking-normal wrap-break-word text-ink-meta">
                                                    {libro.author}
                                                </span>
                                            </span>
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        </li>
                    ))}
                </ul>
            )}
        </IndexCard>
    );
}
