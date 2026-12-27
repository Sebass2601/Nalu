// The small set of marks the blog editor writes, read into plain data:
//
//   ## Subtítulo          a level-2 heading
//   ### Subtítulo menor   a level-3 heading
//   - elemento            a bulleted list (one line per item)
//   1. elemento           a numbered list
//   **negrita**           bold (a single *asterisk* pair still works too)
//   [texto](/products/1)  a link
//   https://...           a link too, typed on its own
//
// A blank line still starts a new paragraph and a single newline still breaks the
// line, so text written before the editor existed reads exactly as it did.
//
// Data, not HTML: the renderer turns each piece into a React element, so nothing
// typed here can become live markup.

export type Block =
    | { type: "paragraph"; text: string }
    | { type: "heading"; level: 2 | 3; text: string }
    // `start` is the number typed on a numbered list's first item. A blank line ends a
    // list, so items typed with blank lines between them are lists of one, and each
    // has to keep its own number.
    | { type: "list"; ordered: boolean; start?: number; items: string[] };

export type Inline =
    | { type: "text"; text: string }
    | { type: "bold"; text: string }
    | { type: "link"; text: string; href: string };

const HEADING = /^(#{2,3})\s+(\S.*)$/;
const BULLET = /^[-*]\s+(\S.*)$/;
const NUMBERED = /^(\d+)[.)]\s+(\S.*)$/;

type LineKind =
    | { kind: "heading"; level: 2 | 3; text: string }
    | { kind: "bullet"; text: string }
    | { kind: "numbered"; number: number; text: string }
    | { kind: "text"; text: string }
    | { kind: "blank" };

function classify(rawLine: string): LineKind {
    const line = rawLine.trim();
    if (line === "") return { kind: "blank" };

    const heading = HEADING.exec(line);
    if (heading) {
        return { kind: "heading", level: heading[1].length as 2 | 3, text: heading[2].trim() };
    }
    const bullet = BULLET.exec(line);
    if (bullet) return { kind: "bullet", text: bullet[1].trim() };
    const numbered = NUMBERED.exec(line);
    if (numbered) return { kind: "numbered", number: Number(numbered[1]), text: numbered[2].trim() };

    return { kind: "text", text: line };
}

export function parseBlocks(content: string | null): Block[] {
    if (content == null) return [];

    const blocks: Block[] = [];
    let paragraph: string[] = [];
    let list: { ordered: boolean; start?: number; items: string[] } | null = null;

    const flush = () => {
        if (paragraph.length > 0) blocks.push({ type: "paragraph", text: paragraph.join("\n") });
        if (list != null) blocks.push({ type: "list", ...list });
        paragraph = [];
        list = null;
    };

    for (const rawLine of content.split(/\r?\n/)) {
        const line = classify(rawLine);

        if (line.kind === "blank") {
            flush();
        } else if (line.kind === "heading") {
            flush();
            blocks.push({ type: "heading", level: line.level, text: line.text });
        } else if (line.kind === "bullet" || line.kind === "numbered") {
            const ordered = line.kind === "numbered";
            if (list == null || list.ordered !== ordered) {
                flush();
                list = line.kind === "numbered"
                    ? { ordered, start: line.number, items: [] }
                    : { ordered, items: [] };
            }
            list.items.push(line.text);
        } else {
            if (list != null) flush();
            paragraph.push(line.text);
        }
    }
    flush();

    return blocks;
}

const LINK = /\[([^\]\n]+)\]\(([^)\s]+)\)/g;
const BOLD = /\*\*(\S(?:[^\n]*?\S)?)\*\*|\*([^*\s]|[^*\s][\s\S]*?[^*\s])\*/g;

// Only addresses that cannot run code or leave the site unannounced: a path on
// this site, a web page, or an email address.
export function safeHref(href: string): string | null {
    if (href.startsWith("/") && !href.startsWith("//")) return href;
    if (/^https?:\/\/[^\s/]/i.test(href)) return href;
    if (/^mailto:[^\s@]+@[^\s@]+$/i.test(href)) return href;
    return null;
}

function stripBold(text: string) {
    return text.replace(BOLD, (_, double, single) => double ?? single);
}

// An address typed on its own, up to the next space, quote or angle bracket.
const ADDRESS = /\bhttps?:\/\/[^\s<>"“”«»]+/gi;
const ADDRESS_OR_BOLD = new RegExp(`(${ADDRESS.source})|${BOLD.source}`, "gi");

// The address without the punctuation of the sentence around it. A closing bracket
// is dropped only when the address never opened it: "(https://a.org/b)" loses it,
// "https://a.org/b(1)" does not.
function trimAddress(address: string) {
    let end = address.length;
    while (end > 0) {
        const last = address[end - 1];
        const kept = address.slice(0, end);
        const unopened =
            (last === ")" && kept.split(")").length > kept.split("(").length) ||
            (last === "]" && kept.split("]").length > kept.split("[").length);
        if (!unopened && !/[.,;:!?…'’*]/.test(last)) break;
        end -= 1;
    }
    return address.slice(0, end);
}

function pushAddress(typed: string, around: "text" | "bold", out: Inline[]) {
    const address = trimAddress(typed);
    if (safeHref(address) == null) {
        out.push({ type: around, text: typed });
        return;
    }
    out.push({ type: "link", text: address, href: address });
    if (address.length < typed.length) out.push({ type: around, text: typed.slice(address.length) });
}

// A bold stretch, with any address in it as a link of its own.
function pushBold(text: string, out: Inline[]) {
    let from = 0;
    for (const match of text.matchAll(ADDRESS)) {
        if (match.index > from) out.push({ type: "bold", text: text.slice(from, match.index) });
        pushAddress(match[0], "bold", out);
        from = match.index + match[0].length;
    }
    if (from < text.length) out.push({ type: "bold", text: text.slice(from) });
}

// Whichever starts first wins, so an asterisk inside an address is not read as bold.
function splitText(text: string, out: Inline[]) {
    let from = 0;
    for (const match of text.matchAll(ADDRESS_OR_BOLD)) {
        if (match.index > from) out.push({ type: "text", text: text.slice(from, match.index) });
        if (match[1] != null) pushAddress(match[1], "text", out);
        else pushBold(match[2] ?? match[3], out);
        from = match.index + match[0].length;
    }
    if (from < text.length) out.push({ type: "text", text: text.slice(from) });
}

export function parseInline(text: string): Inline[] {
    const pieces: Inline[] = [];
    let from = 0;

    for (const match of text.matchAll(LINK)) {
        splitText(text.slice(from, match.index), pieces);
        const label = stripBold(match[1]);
        const href = safeHref(match[2]);
        pieces.push(href == null ? { type: "text", text: label } : { type: "link", text: label, href });
        from = match.index + match[0].length;
    }
    splitText(text.slice(from), pieces);

    // Neighbouring plain stretches become one.
    return pieces.reduce<Inline[]>((merged, piece) => {
        const last = merged.at(-1);
        if (piece.type === "text" && last?.type === "text") {
            merged[merged.length - 1] = { type: "text", text: last.text + piece.text };
        } else if (piece.type !== "text" || piece.text !== "") {
            merged.push(piece);
        }
        return merged;
    }, []);
}

const SITE_ORIGIN = "https://naluescuela.com";
const COURSE_PATHS = /^\/(products|categories|courses)\/|^\/clases-gratuitas(\/|$|\?|#)/;

// A link that leads towards a course: what the blog's GA4 event counts.
export function isCourseHref(href: string) {
    const path = href.startsWith(SITE_ORIGIN) ? href.slice(SITE_ORIGIN.length) || "/" : href;
    return path.startsWith("/") && COURSE_PATHS.test(path);
}

// The words alone, marks removed, cut at a word to at most `max` characters. For
// a meta description when none was written.
export function plainExcerpt(content: string | null, max: number) {
    const text = parseBlocks(content)
        .flatMap(block => (block.type === "list" ? block.items : [block.text]))
        .map(line => parseInline(line).map(piece => piece.text).join(""))
        .join(" ")
        .replace(/\s+/g, " ")
        .trim();

    if (text.length <= max) return text;

    let cut = text.slice(0, max - 1);
    if (text[max - 1] !== " ") cut = cut.slice(0, Math.max(cut.lastIndexOf(" "), 0));
    return `${cut.trim()}…`;
}
