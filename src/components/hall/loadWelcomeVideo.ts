const copies = new Map<string, Promise<string>>();
// The address of each copy already here.
const ready = new Map<string, string>();

/** The copy `loadWelcomeVideo` brought earlier in the visit, if there is one. */
export const readyWelcomeVideo = (path: string) => ready.get(path);

// Brings the whole video into memory and gives back an address for that copy.
//
// Waiting for the <video> itself to say it is ready does not work: an iPhone
// downloads nothing until the video is played. The copy is kept for the visit, so
// coming back does not download it again.
//
// Falls back to the file's own address, which then loads as it plays.
export function loadWelcomeVideo(path: string) {
    let copy = copies.get(path);
    if (copy == null) {
        copy = download(path);
        copies.set(path, copy);
    }
    return copy.catch(() => {
        copies.delete(path);
        return path;
    });
}

async function download(path: string) {
    const response = await fetch(path);
    if (!response.ok) throw new Error(`${path} (${response.status})`);
    const address = URL.createObjectURL(await response.blob());
    ready.set(path, address);
    return address;
}

// The still it opens on, drawn before anything is shown. A failure is not worth
// waiting for.
export async function loadWelcomeStill(path: string) {
    const still = new Image();
    still.src = path;
    await still.decode().catch(() => {});
}
