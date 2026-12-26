"use client";

import { Fragment, useEffect, useState, type ReactNode } from "react";

// Forgets everything inside it when the visitor leaves the page, so that coming
// back starts from the beginning.
//
// Next keeps a page one navigates away from, hidden, with its state and its scroll
// positions as they were. Hiding it runs this cleanup, and the new key has the
// contents built again from scratch.
export function FreshEachVisit({ children }: { children: ReactNode }) {
    const [visit, setVisit] = useState(0);

    useEffect(() => () => setVisit(current => current + 1), []);

    return <Fragment key={visit}>{children}</Fragment>;
}
