import "server-only";

import { after } from "next/server";
import { env } from "@/data/env/server";
import { plainExcerpt } from "@/components/prose/richText";
import { EMAIL_FROM } from "@/lib/email";
import { articleEmail } from "../lib/articleEmail";
import { planContactSync } from "../lib/contactSync";
import { claimArticleEmail, releaseArticleEmail, type ClaimedArticle } from "../db/articleEmails";
import { getBlogSubscribers, turnOffBlogEmails } from "../db/subscribers";
import {
    addContact,
    ask,
    blogEmailsConfigured,
    broadcastClient,
    ensureTokenProperty,
    getContacts,
    getSegmentId,
} from "./resendList";

const SUMMARY_LENGTH = 220;

// For the moment an article is first published: claims it now, so its page already
// says so, and sends once the admin has their answer. False when it is not set up.
export async function mailOnFirstPublish(articleId: string) {
    if (!blogEmailsConfigured()) {
        console.error("[blog-email] not sent: RESEND_BROADCAST_API_KEY or AUTH_URL is not set.");
        return false;
    }

    const article = await claimArticleEmail(articleId);
    if (article == null) return false;

    after(async () => {
        try {
            const total = await sendArticleEmail(article);
            console.log(`[blog-email] article ${articleId} mailed to ${total} subscribers.`);
        } catch (error) {
            console.error("[blog-email] could not send:", error);
        }
    });
    return true;
}

// Mails a claimed article to every subscriber, and answers how many there were.
// On failure the claim is undone, so the admin can send it from the article's page.
export async function sendArticleEmail(article: ClaimedArticle) {
    try {
        if (env.AUTH_URL == null) throw new Error("AUTH_URL is not set.");

        const segmentId = await getSegmentId();
        await ensureTokenProperty();
        const total = await syncContacts(segmentId);
        if (total === 0) {
            await releaseArticleEmail(article.id);
            return 0;
        }

        await broadcast(segmentId, article, env.AUTH_URL);
        return total;
    } catch (error) {
        await releaseArticleEmail(article.id);
        throw error;
    }
}

async function syncContacts(segmentId: string) {
    const [contacts, subscribers] = [await getContacts(segmentId), await getBlogSubscribers()];
    const plan = planContactSync(contacts, subscribers);

    await turnOffBlogEmails(plan.declined);

    // Allowed to fail the whole send: whoever left must not get one more email.
    const resend = broadcastClient();
    for (const contact of plan.remove) {
        await ask(() => resend.contacts.remove({ id: contact.id }));
    }

    // Not so here: one address Resend refuses should not leave the rest without it.
    let failed = 0;
    for (const subscriber of plan.add) {
        try {
            await addContact(segmentId, subscriber);
        } catch (error) {
            failed++;
            console.error("[blog-email] could not add a subscriber:", error);
        }
    }

    if (failed > 0 && failed === plan.total) throw new Error("Resend refused every subscriber.");
    return plan.total - failed;
}

async function broadcast(segmentId: string, article: ClaimedArticle, siteUrl: string) {
    const resend = broadcastClient();
    const { subject, html, text } = articleEmail({
        siteUrl,
        slug: article.slug,
        title: article.name,
        summary: article.metaDescription ?? plainExcerpt(article.content, SUMMARY_LENGTH),
    });

    const { id } = await ask(() =>
        resend.broadcasts.create({ segmentId, from: EMAIL_FROM, name: article.name, subject, html, text })
    );

    try {
        await ask(() => resend.broadcasts.send(id));
    } catch (error) {
        // The answer can get lost after the send went through; only a draft is safe to retry.
        const { status } = await ask(() => resend.broadcasts.get(id));
        if (status === "draft") {
            await resend.broadcasts.remove(id);
            throw error;
        }
    }
}
