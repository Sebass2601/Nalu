// Draws public/gallery/frame.webp: the plain dark walnut moulding round every
// painting in /galeria, as a nine-slice for `border-image` (see Moulding.tsx).
//
//   node scripts/renderGalleryFrame.mjs
//
// The moulding is a height map lit from above, like the picture lamps on the wall,
// so all four sides catch the light differently. Needs ffmpeg.
import { spawnSync } from "node:child_process";
import { FRAME_CORNER, FRAME_PROFILE } from "../src/app/features/galeria/lib/frameProfile.ts";

const W = 120; // pixels across the moulding
const C = Math.round(W * FRAME_CORNER); // a corner
const N = C * 2 + W * 8; // the middle stretch is repeated along each side
const OUT = "public/gallery/frame.webp";

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => {
    const t = clamp((x - a) / (b - a));
    return t * t * (3 - 2 * t);
};

// The profile's flat faces, with the corners between them sanded round.
function face(d) {
    const p = FRAME_PROFILE;
    const i = clamp(p.findLastIndex(point => d >= point.inset), 0, p.length - 2);
    const [a, b] = [p[i], p[i + 1]];
    return mix(a.height, b.height, clamp((d - a.inset) / (b.inset - a.inset)));
}
const SANDED = 0.02;
function moulding(d) {
    let sum = 0;
    for (let k = -4; k <= 4; k++) sum += face(d + (k / 4) * SANDED);
    return sum / 9;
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

const height = new Float32Array(N * N);
const grain = new Float32Array(N * N);
for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
        // Folded so that every corner and side is the same piece of wood, and the
        // middle stretch meets itself where it repeats.
        const fx = (Math.min(x, N - 1 - x) + 0.5) / W;
        const fy = (Math.min(y, N - 1 - y) + 0.5) / W;
        const d = Math.min(fx, fy);
        if (d > 1.05) continue;
        const i = y * N + x;

        // Straight grain: long calm streaks, barely bent, and a few fine pores.
        const s = Math.max(fx, fy) + (fx > fy ? 0 : 40);
        const bend = d + 0.1 * noise(s * 0.45, d * 1.5);
        const rings = noise(s * 0.35 + 7, bend * 11);
        const fibre = noise(s * 1.6, bend * 42);
        const pore = smooth(0.8, 0.97, noise(s * 4 + 31, d * 56));
        grain[i] = clamp(0.12 + 0.5 * rings + 0.36 * fibre - 0.22 * pore);
        height[i] = moulding(d) + 0.0008 * grain[i];
    }
}

const at = (x, y) => height[clamp(y, 0, N - 1) * N + clamp(x, 0, N - 1)];

const unit = v => v.map(c => c / Math.hypot(...v));
const LIGHT = unit([-0.3, -0.75, 1]);
const HALF = unit([LIGHT[0], LIGHT[1], LIGHT[2] + 1]);
const ramp = stops => v => {
    const i = Math.max(1, stops.findIndex(([stop]) => v <= stop));
    const [[a, from], [b, to]] = [stops[i - 1], stops[i]];
    return from.map((c, k) => mix(c, to[k], clamp((v - a) / (b - a))));
};
const walnut = ramp([[0, [40, 20, 11]], [0.45, [74, 40, 22]], [0.75, [100, 57, 32]], [1, [124, 74, 43]]]);

const pixels = Buffer.alloc(N * N * 4);
for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
        const edge = Math.min(x, N - 1 - x, y, N - 1 - y);
        if (edge >= W * 1.01) continue;
        const i = y * N + x;
        const n = unit([((at(x - 1, y) - at(x + 1, y)) * W) / 2, ((at(x, y - 1) - at(x, y + 1)) * W) / 2, 1]);
        const dot = v => n[0] * v[0] + n[1] * v[1] + n[2] * v[2];
        const diffuse = Math.max(0, dot(LIGHT));
        const glint = Math.max(0, dot(HALF));
        // The warm floor, reflected in whatever faces down.
        const bounce = 0.16 * Math.max(0, n[1]);
        // The lip lies in the shade of the face.
        const open = 1 - 0.5 * smooth(0.79, 0.87, edge / W);

        // An oiled finish: a soft sheen, never a shine.
        const lit = (0.34 + 0.86 * diffuse + bounce) * open;
        const sheen = 16 * glint ** 6 * open;
        walnut(grain[i]).forEach((c, k) => {
            pixels[i * 4 + k] = Math.round(clamp(c * lit + sheen * [1, 0.86, 0.7][k], 0, 255));
        });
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
