"use client";

import { useState, useTransition } from "react";
import { updateBlogEmails } from "../actions/preferences";

// Saves on the spot: one switch needs no "Guardar" to go with it.
export function BlogEmailsSwitch({
    enabled,
    emailConfirmed,
}: {
    enabled: boolean;
    emailConfirmed: boolean;
}) {
    const [on, setOn] = useState(enabled);
    const [failed, setFailed] = useState(false);
    const [pending, startTransition] = useTransition();

    function toggle() {
        const next = !on;
        setOn(next);
        setFailed(false);
        startTransition(async () => {
            const { error } = await updateBlogEmails(next).catch(() => ({ error: true }));
            if (error) {
                setOn(!next);
                setFailed(true);
            }
        });
    }

    return (
        <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between gap-6">
                <div className="flex flex-col gap-1">
                    <span id="blog-emails-label" className="font-sans text-base text-ink-bright">
                        Recibir los nuevos artículos del blog
                    </span>
                    <span className="font-sans text-sm text-ink-meta">
                        Un correo cada vez que publicamos un artículo.
                    </span>
                </div>

                <div className="flex shrink-0 items-center gap-3">
                    <span aria-hidden className="hidden font-sans text-sm text-ink-body sm:inline">
                        {on ? "Activado" : "Desactivado"}
                    </span>
                    <button
                        type="button"
                        role="switch"
                        aria-checked={on}
                        aria-labelledby="blog-emails-label"
                        disabled={pending}
                        onClick={toggle}
                        className={`relative h-7 w-12 cursor-pointer rounded-full border transition-colors focus-visible:ring-2 focus-visible:ring-gold/60 focus-visible:outline-none disabled:cursor-wait ${
                            on ? "border-gold bg-gold" : "border-gold/40 bg-white/5"
                        }`}
                    >
                        <span
                            className={`absolute top-1/2 left-1 size-5 -translate-y-1/2 rounded-full transition-transform ${
                                on ? "translate-x-4.5 bg-[#0a1628]" : "bg-ink-body"
                            }`}
                        />
                    </button>
                </div>
            </div>

            {on && !emailConfirmed && (
                <p className="font-sans text-sm text-ink-body">
                    Empezarás a recibirlos cuando confirmes tu email.
                </p>
            )}
            <p role="status" className="text-sm text-red-400 empty:hidden">
                {failed && "No pudimos guardar el cambio. Inténtalo de nuevo."}
            </p>
        </div>
    );
}
