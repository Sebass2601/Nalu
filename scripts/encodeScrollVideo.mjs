// Encodes a video for scroll scrubbing (`ScrollVideo`), then checks the result.
//
//   pnpm video:encode-scroll art/scroll-test/castillo-1.mp4 public/castle-videos/video-1.mp4
//
// The settings that matter are a short keyframe interval and no B-frames. A normal
// MP4 stores a full picture only every few seconds; reaching any other frame means
// decoding forward from the last full one, which is what makes scrolling backwards
// stutter. Here a full picture comes every 6 frames, so any seek decodes at most 6,
// and without B-frames each frame depends only on earlier ones.
//
// Measured on the first castle video against Kling's original: a keyframe on every
// frame at CRF 26 was 6.0 MB at 34.0 dB PSNR; this is 6.9 MB at 42.3 dB.
//
//   libx264       decodes in every browser.
//   no audio      a scrubbed video is silent; the track is dead weight.
//   +faststart    index at the front of the file.
//   ≤1920px       longest side capped; phones gain nothing beyond it.
//
// It also saves the first frame beside the video, as a .webp of the same name: what
// `ScrollVideo` shows in its place when the video fails or takes too long.

import { execFile, spawn } from "node:child_process";
import { existsSync, mkdirSync, statSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

// Higher is smaller and softer.
const CRF = "20";
// Frames between full pictures: the most a seek ever has to decode.
const KEYFRAME_INTERVAL = 6;
const MAX_SIDE = 1920;

function fail(message) {
    console.error(`\n✗ ${message}\n`);
    process.exit(1);
}

const [input, output] = process.argv.slice(2).map(p => p && resolve(p));
if (!input || !output) fail("Usage: pnpm video:encode-scroll <input> <output.mp4>");
if (!existsSync(input)) fail(`Not found: ${input}`);
if (!output.endsWith(".mp4")) fail("Output must be an .mp4 file.");
if (input === output) fail("Output must be a different file from the input.");
mkdirSync(dirname(output), { recursive: true });

const scale =
    `scale='if(gte(iw,ih),min(${MAX_SIDE},iw),-2)':'if(gte(iw,ih),-2,min(${MAX_SIDE},ih))'`;

await new Promise((done, reject) => {
    const ffmpeg = spawn(
        "ffmpeg",
        [
            "-y", "-v", "error", "-stats",
            "-i", input,
            "-an",
            "-vf", scale,
            "-c:v", "libx264", "-preset", "slow", "-crf", CRF,
            "-g", String(KEYFRAME_INTERVAL), "-keyint_min", String(KEYFRAME_INTERVAL),
            "-sc_threshold", "0", "-bf", "0",
            "-pix_fmt", "yuv420p",
            "-movflags", "+faststart",
            output,
        ],
        { stdio: "inherit" },
    );
    ffmpeg.on("error", () => reject(new Error("ffmpeg is not installed. Run: sudo apt install ffmpeg")));
    ffmpeg.on("close", code => (code === 0 ? done() : reject(new Error(`ffmpeg exited with ${code}`))));
}).catch(e => fail(e.message));

// Keyframes must come at least every KEYFRAME_INTERVAL frames, or backward scrubbing stutters.
const countFrames = async keyOnly => {
    const { stdout } = await execFileAsync("ffprobe", [
        "-v", "error",
        ...(keyOnly ? ["-skip_frame", "nokey"] : []),
        "-select_streams", "v:0",
        "-count_frames",
        "-show_entries", "stream=nb_read_frames,width,height,r_frame_rate",
        "-of", "json",
        output,
    ]);
    return JSON.parse(stdout).streams[0];
};
const [all, keys] = await Promise.all([countFrames(false), countFrames(true)]);
const neededKeys = Math.ceil(all.nb_read_frames / KEYFRAME_INTERVAL);
if (Number(keys.nb_read_frames) < neededKeys) {
    fail(`Only ${keys.nb_read_frames} keyframes in ${all.nb_read_frames} frames; expected at least ${neededKeys}.`);
}

const still = output.replace(/\.mp4$/, ".webp");
await execFileAsync("ffmpeg", [
    "-y", "-v", "error",
    "-i", output,
    "-frames:v", "1",
    "-c:v", "libwebp", "-quality", "80", "-compression_level", "6",
    still,
]).catch(e => fail(`Could not save the first frame: ${e.message}`));

const megabytes = statSync(output).size / 1024 ** 2;
console.log(
    `\n✓ ${output}\n  ${all.width}x${all.height}, ${all.nb_read_frames} frames at ${all.r_frame_rate} fps, ` +
        `a keyframe every ${KEYFRAME_INTERVAL} (${keys.nb_read_frames} in all), ${megabytes.toFixed(1)} MB\n` +
        `✓ ${still}\n`,
);
