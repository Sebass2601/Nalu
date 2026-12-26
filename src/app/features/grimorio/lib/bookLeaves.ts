// One page of the book: which section it shows (the index or an entry), and which
// page of that section.
export type Leaf = { entry: number; page: number };

// `null` is the closed book, with its cover showing.
export type Position = Leaf | null;

// Lays every entry's pages end to end. An entry always has at least one page.
export function buildLeaves(pageCounts: number[]): Leaf[] {
    return pageCounts.flatMap((count, entry) =>
        Array.from({ length: Math.max(1, count) }, (_, page) => ({
            entry,
            page,
        }))
    );
}

// Where a position falls among the leaves; -1 is the cover. When a resize leaves
// an entry with fewer pages, its last one stands in, so the reader keeps their place.
export function leafIndex(leaves: Leaf[], position: Position): number {
    if (position == null) return -1;

    return leaves.findLastIndex(
        leaf => leaf.entry === position.entry && leaf.page <= position.page
    );
}

// The position `step` leaves away. Past either end the book closes.
export function turn(
    leaves: Leaf[],
    position: Position,
    step: 1 | -1
): Position {
    return leaves[leafIndex(leaves, position) + step] ?? null;
}
