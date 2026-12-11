import "server-only";

import { env } from "@/data/env/server";
import { sendEmail } from "@/lib/email";
import {
    issueEmailVerification,
    withdrawEmailVerification,
} from "../db/emailVerification";
import { emailVerificationEmail, verifyLink } from "../lib/emailVerification";

// Sends "confirm your email" to the account's current address.
//
// Answers "skipped" when there was nothing to send — already confirmed, account
// gone, or a link sent within the last couple of minutes — and throws when an
// email should have gone out and did not.
//
// Called from three places: sign-up, a changed address on /profile, and the
// "send it again" button on the reminder.
export async function sendEmailVerification(userId: string) {
    // Checked before a key is issued, so a misconfigured server does not leave
    // keys behind that no email will ever carry.
    if (env.AUTH_URL == null) {
        throw new Error(
            "AUTH_URL is not set, so the confirmation link has no address to point at."
        );
    }

    const issued = await issueEmailVerification(userId);
    if (issued == null) return "skipped" as const;

    const { subject, html, text } = emailVerificationEmail({
        name: issued.name,
        link: verifyLink(env.AUTH_URL, issued.token),
    });

    try {
        await sendEmail({ to: issued.email, subject, html, text });
    } catch (error) {
        await withdrawEmailVerification(issued.token);
        throw error;
    }

    return "sent" as const;
}
