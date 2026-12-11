"use client";

import { useActionState, useSyncExternalStore } from "react";
import { XIcon } from "lucide-react";
import { resendEmailVerification } from "../actions/emailVerification";

// "Hidden for this visit" lives in sessionStorage: closing the reminder should
// keep it out of the way while browsing, not forever — it comes back on the
// next visit until the address is confirmed.
const DISMISS_KEY = "verify-email-reminder:dismissed";
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
    };
}

// Wrapped because sessionStorage can throw on access (private windows, locked
// down settings), and a reminder is never worth breaking the page over.
function readDismissed() {
    try {
        return sessionStorage.getItem(DISMISS_KEY) === "true";
    } catch {
        return false;
    }
}

function dismiss() {
    try {
        sessionStorage.setItem(DISMISS_KEY, "true");
    } catch {
        // Not remembered, but still closed for as long as this page is open.
    }
    for (const listener of listeners) listener();
}

export function VerifyEmailReminderBar({ email }: { email: string }) {
    // The server cannot see sessionStorage, so it draws nothing and the browser
    // decides once it takes over. The other way round — drawing it and then
    // hiding it — would flash the reminder at someone who already closed it.
    const dismissed = useSyncExternalStore(subscribe, readDismissed, () => true);
    const [state, action, pending] = useActionState(resendEmailVerification, {});

    if (dismissed) return null;

    return (
        // Just under the fixed navbar (h-24), above the page but below the
        // navbar's own z-50, so the user menu still opens over it.
        <div
            role="status"
            className="fixed inset-x-0 top-24 z-40 flex justify-center px-3 pt-2 pointer-events-none"
        >
            <div className="pointer-events-auto flex max-w-xl items-start gap-3 rounded-lg border border-gold/40 bg-[#0a1628]/95 px-4 py-2 font-sans text-sm text-ink-body shadow-lg shadow-black/40 backdrop-blur-md">
                <div className="flex flex-col gap-1">
                    <p>
                        Confirma tu email: te enviamos un enlace a{" "}
                        <span className="text-ink-bright wrap-anywhere">{email}</span>.
                    </p>
                    {state.message != null ? (
                        <p className="text-ink-bright">{state.message}</p>
                    ) : (
                        <form action={action}>
                            <button
                                type="submit"
                                disabled={pending}
                                className="text-gold underline hover:text-gold-bright disabled:opacity-50 cursor-pointer"
                            >
                                {pending ? "Enviando..." : "Enviar otro enlace"}
                            </button>
                        </form>
                    )}
                </div>
                <button
                    type="button"
                    onClick={dismiss}
                    aria-label="Cerrar aviso"
                    className="mt-0.5 shrink-0 text-ink-body hover:text-white cursor-pointer"
                >
                    <XIcon className="size-4" aria-hidden />
                </button>
            </div>
        </div>
    );
}
