// A picture's own pixels, read by the browser that just uploaded it.
export async function readImageSize(url: string) {
    const image = new Image();
    image.src = url;

    try {
        await image.decode();
        return { url, width: image.naturalWidth, height: image.naturalHeight };
    } catch {
        return { url, width: null, height: null };
    }
}
