import Link from "next/link";

const BOX = "mt-0.5 size-4 shrink-0 cursor-pointer accent-gold";
const LABEL = "flex cursor-pointer items-start gap-2.5 font-sans text-sm leading-snug text-ink-body";

// The two questions every new account answers. The blog one starts unticked:
// a box somebody else ticked is not a yes.
export function ConsentCheckboxes({
    termsError,
    blogEmails = false,
}: {
    termsError?: string;
    blogEmails?: boolean;
}) {
    return (
        <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-1">
                <label className={LABEL}>
                    <input type="checkbox" name="terms" required className={BOX} />
                    <span>
                        Acepto los{" "}
                        {/* A tab of its own, so what is already typed stays put. */}
                        <Link
                            href="/terminos"
                            target="_blank"
                            className="text-ink-bright underline hover:text-white"
                        >
                            términos y condiciones
                        </Link>
                        .
                    </span>
                </label>
                {termsError && <p className="text-sm text-red-400">{termsError}</p>}
            </div>

            <label className={LABEL}>
                <input type="checkbox" name="blogEmails" defaultChecked={blogEmails} className={BOX} />
                <span>
                    Quiero recibir por correo los nuevos artículos del Blog de Nalu.{" "}
                    <span className="text-ink-meta">(Opcional)</span>
                </span>
            </label>
        </div>
    );
}
