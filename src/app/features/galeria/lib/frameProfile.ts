// The shape of the paintings' moulding, cut across: how far in from its outer edge
// each point is, and how far it stands off the wall, both in moulding widths.
//
// A flat face with its outer edge just eased, dropping at the inside to a narrow
// lip beside the canvas. `Moulding` folds one flat strip between each two points,
// and scripts/renderGalleryFrame.mjs paints the texture they carry, so after a
// change here run that script again.
export const FRAME_PROFILE = [
    { inset: 0, height: 0.6 },
    { inset: 0.07, height: 0.67 },
    { inset: 0.8, height: 0.6 },
    { inset: 0.88, height: 0.34 },
    { inset: 1, height: 0.3 },
] as const;

// Where the canvas lies, on the same scale.
export const CANVAS_HEIGHT = 0.24;

// How much of the texture belongs to each corner, in moulding widths: the mitre,
// and a little over.
export const FRAME_CORNER = 1.2;
