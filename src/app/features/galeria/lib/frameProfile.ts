// The shape of the paintings' moulding, cut across: how far in from its outer edge
// each point is, and how far it stands off the wall, both in moulding widths.
//
// It rises steeply from the edge, rounds over, and slopes down to a gilt slip
// beside the canvas. `Painting` folds one flat strip between each two points, and
// scripts/renderGalleryFrame.mjs paints the texture they carry, so after a change
// here run that script again.
export const FRAME_PROFILE = [
    { inset: 0, height: 0.26 },
    { inset: 0.1, height: 0.5 },
    { inset: 0.32, height: 0.64 },
    { inset: 0.56, height: 0.56 },
    { inset: 0.8, height: 0.3 },
    { inset: 1, height: 0.22 },
] as const;

// Where the canvas lies, on the same scale.
export const CANVAS_HEIGHT = 0.16;

// How much of the texture belongs to each corner, in moulding widths: the carved
// ornament runs this far along both sides.
export const FRAME_CORNER = 1.8;
