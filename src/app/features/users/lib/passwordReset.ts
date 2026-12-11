import { actionEmail } from "@/lib/emailTemplate";
import { oneTimeLink } from "./oneTimeTokens";

// The pure half of password reset: its rules, its link and its email. No
// database and no network here, so each can be tested on its own. The half
// that touches storage is ../db/passwordReset.ts; making and hashing the key
// itself is shared with email confirmation, in ./oneTimeTokens.ts.

// How long a link works. Long enough to find the email, short enough that an
// old message sitting in an inbox is not a standing way into the account.
export const RESET_TOKEN_TTL_MS = 60 * 60 * 1000;

// How soon the same address may be sent another link. Each request otherwise
// costs a real email, and the form takes any address — without this, it is a
// free machine for filling a stranger's inbox (and burning the 100-a-day free
// Resend allowance). Short enough that someone whose first email went astray
// is not left waiting.
export const RESET_RESEND_COOLDOWN_MS = 2 * 60 * 1000;

// Where the email's link lands. A route handler, not the page: it moves the
// key out of the address bar before the page — and the Google Analytics tag
// on every page — ever sees it. See src/app/(auth)/restablecer-contrasena/enlace/route.ts.
export const RESET_LINK_PATH = "/restablecer-contrasena/enlace";
export const RESET_PAGE_PATH = "/restablecer-contrasena";

// The cookie that carries the key from that route to the page's form.
export const RESET_COOKIE = "nalu-password-reset";

// Marks this key's rows in the shared `verification_tokens` table.
export const RESET_PREFIX = "password-reset:";

export function resetLink(siteUrl: string, token: string) {
    return oneTimeLink(siteUrl, RESET_LINK_PATH, token);
}

export function passwordResetEmail({ name, link }: { name: string; link: string }) {
    const minutes = RESET_TOKEN_TTL_MS / 60_000;

    return {
        subject: "Restablece tu contraseña de Nalu",
        ...actionEmail({
            name,
            lines: [
                "Recibimos una solicitud para restablecer la contraseña de tu cuenta de Nalu.",
            ],
            buttonLabel: "Elegir nueva contraseña",
            link,
            notes: [
                `El enlace funciona una sola vez y caduca en ${minutes} minutos.`,
                "Si no pediste este cambio, ignora este email: tu contraseña sigue igual.",
            ],
        }),
    };
}
