"use server";

import { after } from "next/server";
import { hash } from "bcryptjs";
import { sendEmailVerification } from "@/app/features/users/email/sendEmailVerification";
import { sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/drizzle/db";
import { UserTable } from "@/drizzle/schema";
import { signIn } from "@/auth";
import { safeReturnPath } from "@/lib/returnPath";
import { signUpSchema } from "@/data/schemas/auth";

// The shape of what this action hands back to the form. Either a general
// `error` (e.g. duplicate email) or per-field messages (e.g. password too short).
export type SignUpState = {
    error?: string;
    fieldErrors?: {
        name?: string[];
        email?: string[];
        password?: string[];
        terms?: string[];
    };
    // Handed back so the box stays as the person left it after an error.
    blogEmails?: boolean;
};

// Signature required by useActionState: (previousState, formData) => newState.
export async function signUp(
    _prevState: SignUpState | undefined,
    formData: FormData,
): Promise<SignUpState> {
    // Pull the raw values out of the submitted form and validate them.
    const parsed = signUpSchema.safeParse({
        name: formData.get("name"),
        email: formData.get("email"),
        password: formData.get("password"),
        terms: formData.get("terms"),
        blogEmails: formData.get("blogEmails"),
    });

    if (!parsed.success) {
        // Turn zod's error into simple { fieldName: [messages] } for the form.
        return {
            fieldErrors: z.flattenError(parsed.error).fieldErrors,
            blogEmails: formData.get("blogEmails") === "on",
        };
    }

    const { name, email, password, blogEmails } = parsed.data;

    const existing = await db.query.UserTable.findFirst({
        where: sql`lower(${UserTable.email}) = ${email}`,
    });
    if (existing) {
        return { error: "Ya hay una cuenta con este email.", blogEmails };
    }

    const hashedPassword = await hash(password, 12);

    const [created] = await db
        .insert(UserTable)
        .values({
            name,
            email,
            password: hashedPassword,
            termsAcceptedAt: new Date(),
            blogEmails,
        })
        .returning({ id: UserTable.id });

    // "Confirm your email", sent once the response is on its way so the new
    // member is not kept waiting on Resend. Nothing is locked until they
    // click it — they are signed in just below either way — so a failure here
    // is logged, not shown; the reminder on every page offers to send it
    // again. `after` still runs when `signIn` below ends the action by
    // throwing its redirect.
    after(async () => {
        try {
            await sendEmailVerification(created.id);
        } catch (error) {
            console.error("[email-verify] could not send after sign-up:", error);
        }
    });

    // On success this redirects (it throws internally), so nothing below runs.
    // Same validated hand-off as the login form: the value came from a query
    // parameter, so it is checked immediately before it becomes a redirect.
    await signIn("credentials", {
        email,
        password,
        redirectTo: safeReturnPath(formData.get("next")?.toString()),
    });

    // Only here to satisfy the return type; unreachable on success.
    return {};
}
