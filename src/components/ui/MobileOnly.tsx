import type { ReactNode } from "react";

/**
 * A phone held upright. Code that must agree with `MobileOnly` (such as whether
 * to download anything) reads this; the class names below are the same test in CSS.
 */
export const MOBILE_PORTRAIT_QUERY = "(orientation: portrait) and (max-width: 767px)";

/**
 * Shows `children` on a phone held upright and `notice` everywhere else
 * (computers, tablets, phones turned sideways). Decided in CSS, so the right one
 * is on screen from the first paint, before any JavaScript runs.
 */
export function MobileOnly({ children, notice }: { children: ReactNode; notice: ReactNode }) {
    return (
        <>
            <div className="[@media(orientation:landscape),(min-width:768px)]:hidden">{children}</div>
            <div className="hidden [@media(orientation:landscape),(min-width:768px)]:block">{notice}</div>
        </>
    );
}
