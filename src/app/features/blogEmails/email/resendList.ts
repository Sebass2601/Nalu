import "server-only";

import { Resend } from "resend";
import { env } from "@/data/env/server";
import { TOKEN_PROPERTY } from "../lib/articleEmail";
import type { ResendContact, Subscriber } from "../lib/contactSync";

// The list of blog subscribers as Resend keeps it: a "segment" of contacts, made
// the first time it is needed.

const SEGMENT_NAME = "Blog de Nalu";
const PAGE_SIZE = 100;
// Resend takes 10 requests a second for the whole account; this leaves room for
// the password and confirmation emails.
const PAUSE_MS = 200;
const MAX_ATTEMPTS = 4;

export function blogEmailsConfigured() {
    return env.RESEND_BROADCAST_API_KEY != null && env.AUTH_URL != null;
}

let client: Resend | undefined;
export function broadcastClient() {
    if (env.RESEND_BROADCAST_API_KEY == null) {
        throw new Error("RESEND_BROADCAST_API_KEY is not set (see deploy/README.md).");
    }
    return (client ??= new Resend(env.RESEND_BROADCAST_API_KEY));
}

const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

type Answer<T> = { data: T | null; error: { name: string; message: string } | null };

// The SDK reports a failure instead of throwing it; this throws, after giving a
// "too many requests" some time to pass.
export async function ask<T>(request: () => Promise<Answer<T>>): Promise<T> {
    for (let attempt = 1; ; attempt++) {
        const { data, error } = await request();
        await wait(PAUSE_MS);

        if (error == null && data != null) return data;
        if (error?.name !== "rate_limit_exceeded" || attempt === MAX_ATTEMPTS) {
            throw new Error(`Resend: ${error?.name}: ${error?.message}`);
        }
        await wait(1000 * attempt);
    }
}

export async function getSegmentId() {
    const resend = broadcastClient();
    const { data } = await ask(() => resend.segments.list({ limit: PAGE_SIZE }));
    const existing = data.find(segment => segment.name === SEGMENT_NAME);
    if (existing != null) return existing.id;

    return (await ask(() => resend.segments.create({ name: SEGMENT_NAME }))).id;
}

export async function ensureTokenProperty() {
    const resend = broadcastClient();
    const { data } = await ask(() => resend.contactProperties.list({ limit: PAGE_SIZE }));
    if (data.some(property => property.key === TOKEN_PROPERTY)) return;

    await ask(() => resend.contactProperties.create({ key: TOKEN_PROPERTY, type: "string" }));
}

export async function getContacts(segmentId: string) {
    const resend = broadcastClient();
    const contacts: ResendContact[] = [];

    for (let after: string | undefined; ; after = contacts.at(-1)?.id) {
        const page = await ask(() =>
            resend.contacts.list({ segmentId, limit: PAGE_SIZE, ...(after ? { after } : {}) })
        );
        contacts.push(...page.data);
        if (!page.has_more || page.data.length === 0) return contacts;
    }
}

export async function addContact(segmentId: string, { email, token }: Subscriber) {
    const resend = broadcastClient();
    const properties = { [TOKEN_PROPERTY]: token };

    try {
        await ask(() => resend.contacts.create({ email, properties, segments: [{ id: segmentId }] }));
    } catch {
        // Most likely a contact Resend already has outside this list.
        await ask(() => resend.contacts.update({ email, properties }));
        await ask(() => resend.contacts.segments.add({ email, segmentId }));
    }
}

// Forgets whatever Resend remembers of this address, "unsubscribed" included, so
// that someone who turns the emails back on is added afresh at the next send.
export async function forgetContact(email: string) {
    if (!blogEmailsConfigured()) return;
    const { error } = await broadcastClient().contacts.remove({ email });
    if (error != null && error.name !== "not_found") {
        throw new Error(`Resend: ${error.name}: ${error.message}`);
    }
}
