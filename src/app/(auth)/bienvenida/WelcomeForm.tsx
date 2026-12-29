"use client";

import { useActionState } from "react";
import { finishSignUp } from "@/app/features/blogEmails/actions/preferences";
import { ConsentCheckboxes } from "@/app/features/blogEmails/components/ConsentCheckboxes";

export function WelcomeForm({ next }: { next: string }) {
    const [state, action, pending] = useActionState(finishSignUp, undefined);

    return (
        <form action={action} className="flex flex-col gap-5">
            <input type="hidden" name="next" value={next} />
            <div className="flex flex-col gap-2 text-center">
                <h1 className="text-2xl tracking-widest text-ink-bright">Un último paso</h1>
                <p className="font-sans text-sm leading-relaxed text-ink-body">
                    Tu cuenta está casi lista.
                </p>
            </div>

            <ConsentCheckboxes termsError={state?.termsError} blogEmails={state?.blogEmails} />

            <button
                type="submit"
                disabled={pending}
                className="cursor-pointer rounded-md bg-gold px-4 py-2 font-bold tracking-widest text-[#0a1628] hover:bg-gold-bright disabled:opacity-50"
            >
                {pending ? "Un momento..." : "Continuar"}
            </button>
        </form>
    );
}
