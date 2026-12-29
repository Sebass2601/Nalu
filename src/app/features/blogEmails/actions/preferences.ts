"use server";

import { after } from "next/server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { consentSchema } from "@/data/schemas/auth";
import { safeReturnPath } from "@/lib/returnPath";
import { getCurrentUser } from "../../users/actions/currentUser";
import { acceptTerms, setBlogEmailsById, setBlogEmailsByToken } from "../db/subscribers";
import { forgetContact } from "../email/resendList";

// A "yes" that comes after leaving through Gmail's button, which Resend remembers.
function forgetOldRefusal(email: string) {
    after(async () => {
        try {
            await forgetContact(email);
        } catch (error) {
            console.error("[blog-email] could not clear the contact:", error);
        }
    });
}

// The switch on /profile. Only ever the signed-in account's own.
export async function updateBlogEmails(enabled: boolean) {
    const { userId } = await getCurrentUser();
    if (userId == null || typeof enabled !== "boolean") return { error: true };

    const email = await setBlogEmailsById(userId, enabled);
    if (email == null) return { error: true };
    if (enabled) forgetOldRefusal(email);

    revalidatePath("/profile");
    return { error: false };
}

// The button behind the link in an email. The token stands in for the session, so
// nobody has to sign in to stop receiving mail.
export async function updateBlogEmailsByToken(token: string, enabled: boolean) {
    if (!z.uuid().safeParse(token).success || typeof enabled !== "boolean") return { error: true };

    const email = await setBlogEmailsByToken(token, enabled);
    if (email == null) return { error: true };
    if (enabled) forgetOldRefusal(email);

    return { error: false };
}

export type WelcomeState = { termsError?: string; blogEmails?: boolean };

// The last step of a new Google account, on /bienvenida.
export async function finishSignUp(
    _prevState: WelcomeState | undefined,
    formData: FormData
): Promise<WelcomeState> {
    const { userId } = await getCurrentUser();
    if (userId == null) redirect("/login");

    const parsed = consentSchema.safeParse({
        terms: formData.get("terms"),
        blogEmails: formData.get("blogEmails"),
    });
    if (!parsed.success) {
        return {
            termsError: z.flattenError(parsed.error).fieldErrors.terms?.[0],
            blogEmails: formData.get("blogEmails") === "on",
        };
    }

    await acceptTerms(userId, parsed.data.blogEmails);
    revalidatePath("/", "layout");
    redirect(safeReturnPath(formData.get("next")?.toString()));
}
