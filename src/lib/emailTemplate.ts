// The one shape every email the site sends takes: a greeting, a few lines, one
// gold button, and the small print under it. Plain, inline-styled HTML — mail
// clients ignore stylesheets — plus the same words as text, for clients that
// show no HTML and for spam filters, which look more kindly on a message that
// carries both.

type ActionEmail = {
    name: string;
    // The paragraphs above the button.
    lines: string[];
    buttonLabel: string;
    link: string;
    // The small print below it: how long the link lasts, what to do if this
    // was not you.
    notes: string[];
};

export function actionEmail({ name, lines, buttonLabel, link, notes }: ActionEmail) {
    const text = [
        `Hola, ${name}:`,
        "",
        ...lines,
        "",
        link,
        "",
        ...notes.flatMap(note => [note, ""]),
        "— Nalu",
    ].join("\n");

    const paragraph = (content: string, style: string) =>
        `<p style="${style}">${content}</p>`;
    const body = "font-size:16px;line-height:1.5;margin:0 0 16px;";
    const small = "font-size:14px;line-height:1.5;color:#4a5263;margin:0 0 12px;";

    const html = emailShell(`
    ${paragraph(`Hola, ${escapeHtml(name)}:`, body)}
    ${lines.map(line => paragraph(escapeHtml(line), body)).join("\n    ")}
    ${emailButton(buttonLabel, link)}
    ${notes.map(note => paragraph(escapeHtml(note), small)).join("\n    ")}
    ${paragraph(
        `Si el botón no funciona, copia esta dirección en tu navegador:<br><span style="word-break:break-all;">${escapeHtml(link)}</span>`,
        small
    )}`);

    return { html, text };
}

// The page every email is drawn on: a white card on cream. `below` goes under the card.
export function emailShell(card: string, below = "") {
    return `<!DOCTYPE html>
<html lang="es">
<body style="margin:0;padding:24px;background:#f4f1ea;font-family:Georgia,'Times New Roman',serif;color:#1d2433;">
  <div style="max-width:480px;margin:0 auto;background:#ffffff;border-radius:12px;padding:32px;border:1px solid #e3dccb;">${card}
  </div>${below}
</body>
</html>`;
}

export function emailButton(label: string, link: string) {
    return `<p style="text-align:center;margin:8px 0 24px;">
      <a href="${escapeHtml(link)}"
         style="display:inline-block;background:#face49;color:#0a1628;text-decoration:none;font-weight:bold;letter-spacing:1px;padding:12px 24px;border-radius:6px;">
        ${escapeHtml(label)}
      </a>
    </p>`;
}

// Everything pasted into the HTML goes through here. The name above all: it is
// whatever the person typed at sign-up, and unescaped, a name like
// `<a href="...">` would put a link of the author's choosing inside an email
// that genuinely comes from us.
export function escapeHtml(value: string) {
    return value
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#39;");
}
