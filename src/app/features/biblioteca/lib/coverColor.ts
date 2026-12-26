// The colour a book is bound in, taken from its cover. Plain numbers in and out, so
// it can be tested without a browser; `readCover` is what reads the pixels.

type Rgb = [number, number, number];

// How finely colours are told apart: 16 steps to a channel.
const STEP = 16;
const STEPS = 256 / STEP;

/**
 * The colour covering the most of a picture, as #rrggbb. `pixels` are RGBA, as a
 * canvas gives them; null when all of them are see-through.
 *
 * Each pixel counts for its shade and the shades next to it, so that a sky
 * running from one blue to another is not beaten by a smaller patch of flat colour.
 */
export function dominantColor(pixels: ArrayLike<number>) {
    const count = new Uint32Array(STEPS ** 3);
    const total = new Float64Array(STEPS ** 3 * 3);

    for (let i = 0; i < pixels.length; i += 4) {
        if (pixels[i + 3] < 128) continue;
        const shade =
            Math.floor(pixels[i] / STEP) * STEPS ** 2 +
            Math.floor(pixels[i + 1] / STEP) * STEPS +
            Math.floor(pixels[i + 2] / STEP);
        count[shade]++;
        for (let c = 0; c < 3; c++) total[shade * 3 + c] += pixels[i + c];
    }

    let best = { size: 0, sum: [0, 0, 0] as Rgb };
    for (let r = 0; r < STEPS; r++) {
        for (let g = 0; g < STEPS; g++) {
            for (let b = 0; b < STEPS; b++) {
                if (count[(r * STEPS + g) * STEPS + b] === 0) continue;
                const patch = { size: 0, sum: [0, 0, 0] as Rgb };
                for (const near of neighbours(r, g, b)) {
                    patch.size += count[near];
                    for (let c = 0; c < 3; c++) patch.sum[c] += total[near * 3 + c];
                }
                if (patch.size > best.size) best = patch;
            }
        }
    }

    if (best.size === 0) return null;
    return toHex(best.sum.map(sum => Math.round(sum / best.size)) as Rgb);
}

function* neighbours(r: number, g: number, b: number) {
    for (let x = Math.max(0, r - 1); x <= Math.min(STEPS - 1, r + 1); x++) {
        for (let y = Math.max(0, g - 1); y <= Math.min(STEPS - 1, g + 1); y++) {
            for (let z = Math.max(0, b - 1); z <= Math.min(STEPS - 1, b + 1); z++) {
                yield (x * STEPS + y) * STEPS + z;
            }
        }
    }
}

const GILT = "#f7e3b0";
const SEPIA = "#2b180b";

/** The lettering, gilt or dark, that reads best stamped on `color`. */
export function letteringOn(color: string) {
    return contrast(color, GILT) >= contrast(color, SEPIA) ? GILT : SEPIA;
}

function contrast(a: string, b: string) {
    const [dark, light] = [luminance(a), luminance(b)].sort((x, y) => x - y);
    return (light + 0.05) / (dark + 0.05);
}

// How bright a colour looks, 0 to 1, by the WCAG formula.
function luminance(hex: string) {
    const [r, g, b] = [1, 3, 5].map(at => {
        const channel = parseInt(hex.slice(at, at + 2), 16) / 255;
        return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function toHex(rgb: Rgb) {
    return `#${rgb.map(channel => channel.toString(16).padStart(2, "0")).join("")}`;
}
