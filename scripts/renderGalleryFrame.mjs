// Draws public/gallery/frame.webp: the walnut moulding round every painting in
// /galeria, with its gilt corners, as a nine-slice for `border-image` (see
// Painting.tsx).
//
//   node scripts/renderGalleryFrame.mjs
//
// The carving is a height map lit from above, like the picture lamps on the wall,
// so all four sides catch the light differently. Needs ffmpeg.
import { spawnSync } from "node:child_process";
import { FRAME_CORNER, FRAME_PROFILE } from "../src/app/features/galeria/lib/frameProfile.ts";

const W = 160; // pixels across the moulding
const C = Math.round(W * FRAME_CORNER); // a corner
const N = C * 2 + W * 5; // the middle stretch is repeated along each side
const OUT = "public/gallery/frame.webp";

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => {
    const t = clamp((x - a) / (b - a));
    return t * t * (3 - 2 * t);
};

// The profile as one curve through its points, rather than with their corners.
function moulding(d) {
    const p = FRAME_PROFILE;
    const i = Math.max(0, p.findLastIndex(point => d >= point.inset));
    if (i >= p.length - 1) return p.at(-1).height;
    const [a, b, c, e] = [p[i - 1] ?? p[i], p[i], p[i + 1], p[i + 2] ?? p[i + 1]];
    const span = c.inset - b.inset;
    const t = (d - b.inset) / span;
    const from = ((c.height - a.height) / (c.inset - a.inset)) * span;
    const to = ((e.height - b.height) / (e.inset - b.inset)) * span;
    return (
        (2 * t ** 3 - 3 * t ** 2 + 1) * b.height +
        (t ** 3 - 2 * t ** 2 + t) * from +
        (3 * t ** 2 - 2 * t ** 3) * c.height +
        (t ** 3 - t ** 2) * to
    );
}

// Smooth random values, the stuff the wood grain is made of.
const hash = (x, y) => {
    const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
    return v - Math.floor(v);
};
function noise(x, y) {
    const [xi, yi] = [Math.floor(x), Math.floor(y)];
    const [u, v] = [smooth(0, 1, x - xi), smooth(0, 1, y - yi)];
    return mix(mix(hash(xi, yi), hash(xi + 1, yi), u), mix(hash(xi, yi + 1), hash(xi + 1, yi + 1), u), v);
}

// The corner's carving: a shell opening towards the outer corner, and a scroll
// running out from it along each side. Distances in moulding widths from that
// corner. Everything is drawn for the side running along x; the other mirrors it.
const HEART = { x: 0.6, y: 0.6 };

// One rib of the shell: narrow at the heart, round and full at its end.
function rib(px, py, angle, length) {
    const u = ((px - HEART.x) * Math.cos(angle) + (py - HEART.y) * Math.sin(angle)) / length;
    if (u <= 0 || u >= 1) return 0;
    const v = -(px - HEART.x) * Math.sin(angle) + (py - HEART.y) * Math.cos(angle);
    const half = 0.105 * u ** 0.75 * Math.sqrt(1 - u ** 7) + 0.012;
    const t = Math.abs(v) / half;
    return t < 1 ? Math.sqrt(1 - t * t) * mix(0.55, 1, u) - 0.16 * Math.exp(-((t / 0.2) ** 2)) * u : 0;
}
const RIBS = [0, 27, 54, 81].flatMap(degrees =>
    [225 + degrees, 225 - degrees].map(angle => ({
        angle: (angle * Math.PI) / 180,
        length: 0.6 - degrees * 0.0021,
    })),
);

// A scroll: a rounded stem that thins as it goes and ends rolled up on itself.
function scroll({ from, bow, eye, radius, turns, start, spin, thick, thin }) {
    const points = [];
    const [sx, sy] = [eye.x + radius * Math.cos(start), eye.y + radius * Math.sin(start)];
    for (let i = 0; i < 110; i++) {
        const t = i / 110;
        points.push([
            (1 - t) ** 2 * from.x + 2 * t * (1 - t) * bow.x + t * t * sx,
            (1 - t) ** 2 * from.y + 2 * t * (1 - t) * bow.y + t * t * sy,
        ]);
    }
    for (let i = 0; i <= 120; i++) {
        const t = i / 120;
        const angle = start + spin * turns * t * 2 * Math.PI;
        const r = radius * (1 - 0.86 * t);
        points.push([eye.x + r * Math.cos(angle), eye.y + r * Math.sin(angle)]);
    }
    return points.map(([x, y], i) => ({ x, y, r: mix(thick, thin, i / (points.length - 1)) })).concat({ ...eye, r: thin * 1.9 });
}
const SCROLLS = [
    // The long one, lying along the crest and rolling in towards the canvas.
    scroll({ from: { x: 0.62, y: 0.52 }, bow: { x: 1.02, y: 0.16 }, eye: { x: 1.42, y: 0.47 }, radius: 0.17, turns: 1.35, start: -Math.PI / 2, spin: 1, thick: 0.075, thin: 0.026 }),
    // A short one beneath it, rolling the other way.
    scroll({ from: { x: 0.68, y: 0.6 }, bow: { x: 0.9, y: 0.72 }, eye: { x: 1.03, y: 0.52 }, radius: 0.12, turns: 1.2, start: Math.PI / 2, spin: -1, thick: 0.055, thin: 0.022 }),
];
function ornament(x, y) {
    let h = 0;
    for (const { angle, length } of RIBS) h = Math.max(h, 0.95 * rib(x, y, angle, length));
    const [along, across] = x > y ? [x, y] : [y, x];
    for (const stem of SCROLLS) {
        for (const point of stem) {
            const t = Math.hypot(along - point.x, across - point.y) / point.r;
            if (t < 1) h = Math.max(h, Math.sqrt(1 - t * t) * mix(0.45, 0.95, point.r / 0.075));
        }
    }
    const boss = Math.hypot(x - HEART.x, y - HEART.y) / 0.13;
    return boss < 1 ? Math.max(h, 0.5 + 0.7 * Math.sqrt(1 - boss * boss)) : h;
}

const height = new Float32Array(N * N);
const gold = new Float32Array(N * N);
const grain = new Float32Array(N * N);
for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
        // Folded so that every corner and side is the same carving.
        const fx = (Math.min(x, N - 1 - x) + 0.5) / W;
        const fy = (Math.min(y, N - 1 - y) + 0.5) / W;
        const d = Math.min(fx, fy);
        if (d > 1.02) continue;
        const i = y * N + x;
        const flat = fx > fy; // a top or bottom side, whose grain runs along x

        // Grain: long streaks, bent by a slower wave, and the odd dark pore.
        const s = Math.max(fx, fy) + (flat ? 0 : 40);
        const bend = d + 0.06 * noise(s * 1.1, d * 2) + 0.05 * noise(s * 0.4 + 9, 3);
        const rings = 0.5 + 0.5 * Math.sin(bend * 46 + 5 * noise(s * 0.5, d * 5));
        const fibre = noise(s * 5, d * 95);
        const pore = smooth(0.78, 0.95, noise(s * 9 + 31, d * 130));
        grain[i] = clamp(0.24 + 0.34 * rings + 0.42 * fibre - 0.4 * pore);

        const raised = ornament(fx, fy);
        // The slip beside the canvas is gilt all along, with a bead in it; so is a
        // fine line just inside the outer edge.
        const slip = smooth(0.795, 0.81, d);
        const bead = 0.035 * Math.sqrt(Math.max(0, 1 - ((d - 0.86) / 0.05) ** 2));
        const line = Math.max(0, 1 - ((d - 0.13) / 0.022) ** 2);
        const groove = 0.02 * Math.exp(-(((d - 0.785) / 0.012) ** 2));
        height[i] = moulding(d) + 0.085 * raised + bead + 0.012 * Math.sqrt(line) - groove + 0.0012 * grain[i];
        gold[i] = Math.max(slip, smooth(0, 0.25, raised), smooth(0, 0.3, line));
    }
}

const at = (x, y) => height[clamp(y, 0, N - 1) * N + clamp(x, 0, N - 1)];

// How buried each point is among its neighbours: the dark in the hollows.
function hollow(x, y) {
    let sum = 0;
    for (const r of [3, 6, 11]) {
        for (let k = 0; k < 10; k++) {
            const a = (k / 10) * 2 * Math.PI;
            sum += Math.max(0, at(Math.round(x + r * Math.cos(a)), Math.round(y + r * Math.sin(a))) - at(x, y)) / r;
        }
    }
    return (sum / 30) * W;
}

const unit = v => v.map(c => c / Math.hypot(...v));
const LIGHT = unit([-0.3, -0.75, 1]);
const HALF = unit([LIGHT[0], LIGHT[1], LIGHT[2] + 1]);
const ramp = stops => v => {
    const i = Math.max(1, stops.findIndex(([stop]) => v <= stop));
    const [[a, from], [b, to]] = [stops[i - 1], stops[i]];
    return from.map((c, k) => mix(c, to[k], clamp((v - a) / (b - a))));
};
const gilt = ramp([[0, [44, 20, 5]], [0.3, [122, 72, 18]], [0.55, [196, 138, 48]], [0.78, [240, 198, 104]], [1, [255, 243, 206]]]);
const walnut = ramp([[0, [44, 20, 9]], [0.45, [98, 50, 22]], [0.75, [142, 80, 38]], [1, [178, 110, 58]]]);

const pixels = Buffer.alloc(N * N * 4);
for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
        if (Math.min(x, N - 1 - x, y, N - 1 - y) >= W * 1.01) continue;
        const i = y * N + x;
        const n = unit([((at(x - 1, y) - at(x + 1, y)) * W) / 2, ((at(x, y - 1) - at(x, y + 1)) * W) / 2, 1]);
        const dot = v => n[0] * v[0] + n[1] * v[1] + n[2] * v[2];
        const diffuse = Math.max(0, dot(LIGHT));
        const glint = Math.max(0, dot(HALF));
        // The warm floor, reflected in whatever faces down.
        const bounce = 0.2 * Math.max(0, n[1]);
        const open = 1 - clamp(hollow(x, y) * 0.9, 0, 0.8);

        const metal = gilt(clamp((0.12 + 0.68 * diffuse + bounce) * open + 0.5 * glint ** 34));
        const lit = (0.3 + 0.95 * diffuse + bounce) * open;
        const polish = 95 * glint ** 26 + 26 * glint ** 5 * diffuse;
        const wood = walnut(grain[i]).map((c, k) => c * lit + polish * [1, 0.86, 0.68][k]);
        for (let k = 0; k < 3; k++) {
            pixels[i * 4 + k] = Math.round(clamp(mix(wood[k], metal[k], gold[i]), 0, 255));
        }
        pixels[i * 4 + 3] = 255;
    }
}

const { status } = spawnSync(
    "ffmpeg",
    ["-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgba", "-s", `${N}x${N}`, "-i", "-", "-c:v", "libwebp", "-quality", "84", "-frames:v", "1", OUT],
    { input: pixels, stdio: ["pipe", "inherit", "inherit"] },
);
if (status !== 0) process.exit(1);
console.log(`${OUT}: ${N}x${N}, corners of ${C}`);
