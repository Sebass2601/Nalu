"use client";

import { useRef } from "react";
import { Dialog as DialogPrimitive } from "radix-ui";
import { XIcon } from "lucide-react";
import { ProseWithImages } from "@/components/prose/ProseWithImages";
import {
    Dialog,
    DialogClose,
    DialogOverlay,
    DialogPortal,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import { cinzel } from "@/components/ui/fonts";
import { bevelFace, bevelOutline, Diamond } from "@/components/ui/plaque";
import { PlaqueButton } from "@/components/ui/PlaqueButton";
import { cn } from "@/lib/utils";
import type { Cuadro } from "./Painting";

const CUT = 22;
const FACE = bevelFace(CUT);
const RULE = bevelOutline({ cut: CUT, inset: 0, width: 2 });
const HAIRLINE = bevelOutline({ cut: CUT, inset: 7, width: 1 });

// The button under a painting, and the panel it opens: title, author and what
// there is to say about it.
export function PaintingDetails({
    cuadro,
    isCurrent,
}: {
    cuadro: Cuadro;
    isCurrent: boolean;
}) {
    const panel = useRef<HTMLDivElement>(null);

    return (
        <Dialog>
            <DialogTrigger asChild>
                <PlaqueButton
                    size="sm"
                    // Out of the Tab order while its painting is out of sight.
                    tabIndex={isCurrent ? 0 : -1}
                    aria-label={`Conoce los cuentos que habitan los lienzos: ${cuadro.title}`}
                >
                    {/* Two lines, and closer set on a phone, so it stays clear of the
                        round menu button in the corner. */}
                    <span className="block max-sm:text-[13px] max-sm:tracking-normal">
                        Conoce los cuentos{" "}
                        <span className="block">que habitan los lienzos</span>
                    </span>
                </PlaqueButton>
            </DialogTrigger>

            <DialogPortal>
                <DialogOverlay className="bg-[#050b16]/75 duration-300 supports-backdrop-filter:backdrop-blur-sm" />
                <DialogPrimitive.Content
                    ref={panel}
                    aria-describedby={undefined}
                    // Focus goes to the panel, not to the close button in it.
                    onOpenAutoFocus={event => {
                        event.preventDefault();
                        panel.current?.focus();
                    }}
                    className={cn(
                        cinzel.className,
                        "fixed top-1/2 left-1/2 z-50 w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 outline-none",
                        "data-open:animate-in data-open:duration-300 data-open:fade-in-0 data-open:zoom-in-95",
                        "data-closed:animate-out data-closed:duration-150 data-closed:fade-out-0 data-closed:zoom-out-95"
                    )}
                >
                    <div className="relative bg-[#0a1628] py-9" style={{ clipPath: FACE }}>
                        <div className="max-h-[70svh] overflow-y-auto overscroll-contain px-7 sm:px-10">
                            <DialogTitle
                                className={cn(
                                    cinzel.className,
                                    "px-5 text-center text-2xl leading-tight font-semibold tracking-wide text-balance wrap-break-word text-ink-bright sm:text-3xl"
                                )}
                            >
                                {cuadro.title}
                            </DialogTitle>
                            <p className="mt-3 text-center font-sans text-base tracking-normal wrap-break-word text-ink-meta">
                                Autor: <span className="text-ink-bright">{cuadro.owner}</span>
                            </p>
                            {cuadro.description && (
                                <>
                                    <span
                                        aria-hidden
                                        className="mx-auto my-5 block h-px w-32 bg-linear-to-r from-transparent via-gold/70 to-transparent"
                                    />
                                    <ProseWithImages
                                        content={cuadro.description}
                                        images={[]}
                                    />
                                </>
                            )}
                        </div>
                    </div>

                    <span
                        aria-hidden
                        className="pointer-events-none absolute inset-0 bg-gold"
                        style={{ clipPath: RULE }}
                    />
                    <span
                        aria-hidden
                        className="pointer-events-none absolute inset-0 bg-gold opacity-35"
                        style={{ clipPath: HAIRLINE }}
                    />
                    <Diamond className="top-0 -translate-y-1/2" />
                    <Diamond className="bottom-0 translate-y-1/2" />

                    <DialogClose
                        aria-label="Cerrar"
                        className="absolute top-3.5 right-3.5 cursor-pointer rounded-full p-2.5 text-gold/80 transition-colors duration-200 hover:bg-gold/15 hover:text-gold-bright focus-visible:ring-2 focus-visible:ring-gold/70 focus-visible:outline-none"
                    >
                        <XIcon className="size-5" aria-hidden />
                    </DialogClose>
                </DialogPrimitive.Content>
            </DialogPortal>
        </Dialog>
    );
}
