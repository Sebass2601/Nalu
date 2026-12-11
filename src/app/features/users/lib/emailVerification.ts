import { actionEmail } from "@/lib/emailTemplate";
import { oneTimeLink } from "./oneTimeTokens";

// The pure half of email confirmation: "is this address really yours?",
// answered by clicking a link we sent to it. The half that touches storage is
// ../db/emailVerification.ts.
//
// The rule is soft. An unconfirmed account works exactly like a confirmed one —
// it can sign in, buy and study — and is only reminded, by a small notice,
// until the link is clicked. What does depend on it is anything that trusts the
// address as proof of identity, such as joining a Google sign-in to an existing
// account by matching emails.

// A day. Nothing is locked behind this, so there is no hurry to protect, and
// people often open this kind of email the next morning.
export const VERIFY_TOKEN_TTL_MS = 24 * 60 * 60 * 1000;

// Same reasoning as password reset: every "resend" costs a real email.
export const VERIFY_RESEND_COOLDOWN_MS = 2 * 60 * 1000;

// The link goes to a route handler, which confirms and then sends the browser
// on to a plain page — so the key never sits in the address bar of a page the
// Google Analytics tag can read. See src/app/(auth)/verificar-email/enlace/route.ts.
export const VERIFY_LINK_PATH = "/verificar-email/enlace";
export const VERIFY_PAGE_PATH = "/verificar-email";

// Marks this key's rows in the shared `verification_tokens` table.
export const VERIFY_PREFIX = "email-verify:";

export function verifyLink(siteUrl: string, token: string) {
    return oneTimeLink(siteUrl, VERIFY_LINK_PATH, token);
}

export function emailVerificationEmail({ name, link }: { name: string; link: string }) {
    return {
        subject: "Confirma tu email en Nalu",
        ...actionEmail({
            name,
            lines: [
                // Worded to fit both moments it is sent: a new account, and an
                // address changed from /profile.
                "Confirma que este email es tuyo para dejar tu cuenta de Nalu lista.",
            ],
            buttonLabel: "Confirmar mi email",
            link,
            notes: [
                "El enlace caduca en 24 horas. Si caduca, puedes pedir otro desde la web.",
                "Si no fuiste tú, ignora este email.",
            ],
        }),
    };
}
