"use client";

import { useState, useTransition } from "react";
import { updateBlogEmailsByToken } from "../actions/preferences";

// One button to leave, and a quiet way back for whoever pressed it by mistake.
export function UnsubscribeCard({ token, subscribed }: { token: string; subscribed: boolean }) {
    const [on, setOn] = useState(subscribed);
    const [failed, setFailed] = useState(false);
    const [pending, startTransition] = useTransition();

    function save(next: boolean) {
        setFailed(false);
        startTransition(async () => {
            const { error } = await updateBlogEmailsByToken(token, next).catch(() => ({ error: true }));
            if (error) setFailed(true);
            else setOn(next);
        });
    }

    return (
        <div className="flex flex-col gap-4 text-center">
            <div aria-live="polite" className="flex flex-col gap-4">
                <h1 className="text-2xl tracking-widest text-ink-bright">
                    {on ? "Correos del blog" : "Listo"}
                </h1>
                <p className="font-sans text-sm leading-relaxed text-ink-body">
                    {on
                        ? "¿Quieres dejar de recibir los nuevos artículos del blog?"
                        : "No te enviaremos más correos del blog. Tu cuenta y tus cursos siguen igual."}
                </p>
            </div>

            {on ? (
                <button
                    type="button"
                    disabled={pending}
                    onClick={() => save(false)}
                    className="cursor-pointer rounded-md bg-gold px-4 py-2 font-bold tracking-widest text-[#0a1628] hover:bg-gold-bright disabled:opacity-50"
                >
                    {pending ? "Un momento..." : "Darme de baja"}
                </button>
            ) : (
                <button
                    type="button"
                    disabled={pending}
                    onClick={() => save(true)}
                    className="cursor-pointer font-sans text-sm text-ink-meta underline hover:text-ink-bright disabled:opacity-50"
                >
                    ¿Fue sin querer? Volver a recibirlos
                </button>
            )}

            {failed && (
                <p role="alert" className="text-sm text-red-400">
                    No pudimos guardar el cambio. Inténtalo de nuevo.
                </p>
            )}
        </div>
    );
}
