// Draws public/library/shelves.webp: the bookcases along the wall of /biblioteca,
// one of them to a tile, which repeats without a seam (see LibraryHall.tsx).
//
//   node scripts/renderLibraryShelves.mjs
//
// The same dark oak and old leather as the room in the opening video.
import sharp from "sharp";

const W = 1500;
const H = 1000;
const OUT = "public/library/shelves.webp";

// The same books every time it is run.
let seed = 11;
const random = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
};
const between = (a, b) => a + (b - a) * random();
const pick = list => list[Math.floor(random() * list.length)];

const LEATHERS = [
    "#5a2a1c", "#6b3320", "#43241a", "#7a4a2a", "#3a2a20", "#2f3a30", "#38483a",
    "#25313d", "#2f3f4d", "#5b1f1f", "#6e2b26", "#8a6a3e", "#a3875a", "#b9a27a", "#4a3a2c",
];

const UPRIGHT = 34;
const CORNICE = 78;
const CABINET = 800; // where the cupboards under the shelves begin
const ROWS = 4;
const SHELF = 16;
const BAYS = 3;

const out = [];
const rect = (x, y, w, h, fill, more = "") =>
    out.push(`<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" fill="${fill}" ${more}/>`);

function book(x, base, w, h) {
    const lean = random() < 0.05 ? between(3, 6) : 0;
    const top = base - h;
    out.push(lean ? `<g transform="rotate(${-lean} ${x} ${base})">` : "<g>");
    rect(x, top, w, h, pick(LEATHERS), 'rx="1.5"');
    const style = random();
    const gold = `rgba(214,170,92,${between(0.4, 0.8).toFixed(2)})`;
    if (style < 0.55) {
        // Raised bands, and a label between two of them.
        for (const at of [0.1, 0.27, 0.72, 0.9]) rect(x, top + h * at, w, 2, gold);
        if (w > 20) rect(x + 2, top + h * 0.3, w - 4, h * 0.13, "rgba(20,8,4,0.45)");
    } else if (style < 0.85) {
        rect(x, top + h * 0.06, w, 1.6, gold);
        rect(x, top + h * 0.92, w, 1.6, gold);
        for (let i = 0; i < 4; i++) {
            const line = between(0.25, 0.6) * w;
            rect(x + (w - line) / 2, top + h * (0.24 + i * 0.05), line, 2, gold);
        }
    }
    // Round in the light, dark at its joints.
    rect(x, top, w, h, "url(#round)", 'rx="1.5"');
    out.push("</g>");
    return w + (lean ? h * Math.sin((lean * Math.PI) / 180) + 4 : between(0.5, 1.5));
}

function shelf(left, right, top, base) {
    const tall = base - top;
    rect(left, top, right - left, tall, "#160b06");
    let x = left + 3;
    while (x < right - 16) {
        const chance = random();
        if (chance < 0.05 && x < right - 130) {
            // A few laid flat on top of each other.
            let y = base;
            const w = between(92, 118);
            for (let i = 0; i < 3; i++) {
                const h = between(15, 24);
                y -= h;
                const inset = between(0, 9);
                rect(x + inset, y, w - inset * 1.5, h - 1, pick(LEATHERS), 'rx="2"');
                rect(x + inset, y, w - inset * 1.5, h - 1, "url(#flat)", 'rx="2"');
            }
            x += w + 5;
        } else if (chance < 0.085 && x < right - 90) {
            // A brass sphere of rings.
            const r = tall * 0.27;
            const [cx, cy] = [x + r + 12, base - r - 16];
            const ring = (rx, ry, turn) =>
                out.push(`<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" transform="rotate(${turn} ${cx} ${cy})" fill="none" stroke="#b98a3d" stroke-width="3"/>`);
            ring(r, r, 0); ring(r, r * 0.35, -24); ring(r * 0.4, r, 14);
            out.push(`<circle cx="${cx}" cy="${cy}" r="${r * 0.2}" fill="#d6a652"/>`);
            rect(cx - 3, cy + r, 6, 12, "#8a6227");
            rect(cx - 20, base - 6, 40, 6, "#8a6227");
            x += r * 2 + 26;
        } else {
            const w = Math.min(between(15, 37), right - 3 - x);
            x += book(x, base, w, tall * between(0.66, 0.93));
        }
    }
    // The shelf above keeps the light off the tops of the books.
    rect(left, top, right - left, tall, "url(#under)");
    rect(left, top, 26, tall, "url(#sideL)");
    rect(right - 26, top, 26, tall, "url(#sideR)");
}

rect(0, 0, W, H, "#1a0e07");
const bay = W / BAYS;
for (let i = 0; i < BAYS; i++) {
    const left = i * bay + UPRIGHT / 2;
    const right = (i + 1) * bay - UPRIGHT / 2;
    const step = (CABINET - CORNICE) / ROWS;
    for (let row = 0; row < ROWS; row++) {
        const top = CORNICE + row * step;
        shelf(left, right, top, top + step - SHELF);
        rect(left, top + step - SHELF, right - left, SHELF, "url(#plank)");
    }
    // Two cupboard doors, with a raised panel each.
    rect(left, CABINET, right - left, H - CABINET, "#3a2213");
    const door = (right - left) / 2;
    for (let d = 0; d < 2; d++) {
        const x = left + d * door;
        rect(x + 3, CABINET + 14, door - 6, H - CABINET - 40, "#4a2c19", 'stroke="#1e1008" stroke-width="3"');
        rect(x + 26, CABINET + 38, door - 52, H - CABINET - 88, "#3d2414", 'stroke="#6b4327" stroke-width="3"');
        rect(x + 34, CABINET + 46, door - 68, H - CABINET - 104, "url(#door)");
    }
    out.push(`<circle cx="${left + door - 13}" cy="${CABINET + 90}" r="5" fill="#c4943f"/><circle cx="${left + door + 13}" cy="${CABINET + 90}" r="5" fill="#c4943f"/>`);
}
for (let i = 0; i <= BAYS; i++) {
    const x = i * bay - UPRIGHT / 2;
    rect(x, CORNICE - 10, UPRIGHT, H, "url(#post)");
    rect(x - 5, CABINET - 12, UPRIGHT + 10, 20, "url(#plank)");
}
rect(0, CABINET - 8, W, 16, "url(#plank)");
rect(0, 0, W, CORNICE, "url(#cornice)");
rect(0, H - 26, W, 26, "url(#cornice)");

const gradient = (id, stops, across = false) =>
    `<linearGradient id="${id}" x1="0" y1="0" x2="${across ? 1 : 0}" y2="${across ? 0 : 1}">${stops
        .map(([at, color]) => `<stop offset="${at}" stop-color="${color}"/>`)
        .join("")}</linearGradient>`;

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><defs>
${gradient("round", [[0, "rgba(0,0,0,0.6)"], [0.3, "rgba(255,225,180,0.2)"], [0.55, "rgba(0,0,0,0.05)"], [1, "rgba(0,0,0,0.65)"]], true)}
${gradient("flat", [[0, "rgba(255,225,180,0.2)"], [1, "rgba(0,0,0,0.55)"]])}
${gradient("under", [[0, "rgba(8,3,1,0.92)"], [0.24, "rgba(8,3,1,0.3)"], [0.6, "rgba(8,3,1,0)"]])}
${gradient("sideL", [[0, "rgba(8,3,1,0.75)"], [1, "rgba(8,3,1,0)"]], true)}
${gradient("sideR", [[0, "rgba(8,3,1,0)"], [1, "rgba(8,3,1,0.75)"]], true)}
${gradient("plank", [[0, "#8a5a35"], [0.25, "#5e3a20"], [1, "#2a160b"]])}
${gradient("post", [[0, "#24130a"], [0.2, "#6d4526"], [0.5, "#4d2e18"], [0.8, "#5e3a20"], [1, "#1c0e07"]], true)}
${gradient("door", [[0, "#53321d"], [1, "#3a2213"]])}
${gradient("cornice", [[0, "#2c180c"], [0.3, "#5e3a20"], [0.36, "#2a160b"], [0.5, "#6d4526"], [0.85, "#3a2213"], [1, "#150a05"]])}
</defs>${out.join("")}</svg>`;

const { size } = await sharp(Buffer.from(svg)).webp({ quality: 72 }).toFile(OUT);
console.log(`${OUT}: ${W}x${H}, ${Math.round(size / 1024)} KB`);
