export const WELCOME_VIDEO = "/gallery/video_1.mp4";
export const WELCOME_STILL = "/gallery/video_1.webp";

let copy: Promise<string> | null = null;

// Brings the whole video into memory and gives back an address for that copy.
//
// Waiting for the <video> itself to say it is ready does not work: an iPhone
// downloads nothing until the video is played. The copy is kept for the visit, so
// coming back does not download it again.
//
// Falls back to the file's own address, which then loads as it plays.
export function loadWelcomeVideo() {
    copy ??= (async () => {
        const response = await fetch(WELCOME_VIDEO);
        if (!response.ok) throw new Error(`${WELCOME_VIDEO} (${response.status})`);
        return URL.createObjectURL(await response.blob());
    })();
    return copy.catch(() => {
        copy = null;
        return WELCOME_VIDEO;
    });
}

// The still it opens on, drawn before anything is shown. A failure is not worth
// waiting for.
export async function loadWelcomeStill() {
    const still = new Image();
    still.src = WELCOME_STILL;
    await still.decode().catch(() => {});
}
