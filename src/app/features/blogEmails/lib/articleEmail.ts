import { emailButton, emailShell, escapeHtml } from "@/lib/emailTemplate";

export const UNSUBSCRIBE_PATH = "/baja-blog";
// The contact property holding each subscriber's token; Resend fills it in per person.
export const TOKEN_PROPERTY = "nalu_blog_token";

const WHY = "Recibes este correo porque tienes activadas las novedades del blog en tu cuenta de Nalu Escuela.";

// "There is a new article": its title, a short summary and one button.
//
// The way out is quiet but always there. The visible link opens our own one-button
// page. The text version carries Resend's link instead, because including it is
// what makes Resend add the headers behind Gmail's own "unsubscribe" button.
export function articleEmail({
    siteUrl,
    slug,
    title,
    summary,
}: {
    siteUrl: string;
    slug: string;
    title: string;
    summary: string;
}) {
    const link = new URL(`/blog/${slug}`, siteUrl).toString();
    // Joined by hand: `searchParams` would encode the braces Resend looks for.
    const unsubscribe = `${new URL(UNSUBSCRIBE_PATH, siteUrl)}?t={{{contact.${TOKEN_PROPERTY}}}}`;

    const text = [
        "Nuevo en el Blog de Nalu",
        "",
        title,
        "",
        ...(summary ? [summary, ""] : []),
        `Leer el artículo: ${link}`,
        "",
        "— Nalu",
        "",
        WHY,
        "Darse de baja: {{{RESEND_UNSUBSCRIBE_URL}}}",
    ].join("\n");

    const card = `
    <p style="font-size:13px;letter-spacing:1px;color:#8a6d1f;margin:0 0 12px;">Nuevo en el Blog de Nalu</p>
    <h1 style="font-size:24px;line-height:1.3;margin:0 0 16px;">${escapeHtml(title)}</h1>
    ${summary ? `<p style="font-size:16px;line-height:1.5;margin:0 0 24px;">${escapeHtml(summary)}</p>` : ""}
    ${emailButton("Leer el artículo", link)}`;

    const below = `
  <p style="max-width:480px;margin:16px auto 0;text-align:center;font-size:12px;line-height:1.5;color:#7a7668;">
    ${WHY}<br><a href="${unsubscribe}" style="color:#7a7668;text-decoration:underline;">Dejar de recibirlos</a>
  </p>`;

    return { subject: title, html: emailShell(card, below), text };
}
