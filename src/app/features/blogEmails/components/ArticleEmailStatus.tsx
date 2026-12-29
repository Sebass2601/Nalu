import { ActionButton } from "@/components/ActionButton";
import { sendArticleEmailNow } from "../actions/articleEmail";

// Whether a published article was mailed to the subscribers, and the button to do
// it when it was not: articles from before these emails, or a send that failed.
export function ArticleEmailStatus({ id, emailedOn }: { id: string; emailedOn: string | null }) {
    return (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-lg border px-4 py-3 text-sm">
            <p>
                <span className="font-medium">Correo a los suscriptores:</span>{" "}
                {emailedOn ? `enviado el ${emailedOn}.` : "no se ha enviado."}
            </p>
            {emailedOn == null && (
                <ActionButton
                    action={sendArticleEmailNow.bind(null, id)}
                    requireAreYouSure
                    variant="outline"
                    size="sm"
                >
                    Enviar por correo
                </ActionButton>
            )}
        </div>
    );
}
