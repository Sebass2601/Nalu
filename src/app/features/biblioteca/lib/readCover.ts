import { dominantColor } from "./coverColor";

// Enough pixels to tell which colour covers the most.
const SAMPLE_PX = 96;

// A cover's size and dominant colour, read by the browser that just uploaded it.
// Null when the picture cannot be read.
export async function readCover(url: string) {
    const image = new Image();
    // Without it the browser will not let its pixels be read.
    image.crossOrigin = "anonymous";
    image.src = url;

    try {
        await image.decode();
        const { naturalWidth: width, naturalHeight: height } = image;

        const canvas = document.createElement("canvas");
        canvas.width = canvas.height = SAMPLE_PX;
        const context = canvas.getContext("2d");
        if (context == null || width === 0) return null;
        context.drawImage(image, 0, 0, SAMPLE_PX, SAMPLE_PX);
        const color = dominantColor(
            context.getImageData(0, 0, SAMPLE_PX, SAMPLE_PX).data
        );

        return color == null ? null : { image: { url, width, height }, color };
    } catch {
        return null;
    }
}
