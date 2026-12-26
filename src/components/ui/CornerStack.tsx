import type { ReactNode } from "react";

// The column of round buttons in the bottom right corner of every page. The
// first child sits in the corner and each one after it goes on top, so no button
// has to know how tall the ones below it are.
//
// Held off the bottom edge by the home indicator's height on the phones that
// have one. `z-40` puts it over the page and under the navbar's `z-50`.
//
// The column is as tall as the screen minus the 72px navbar. On a phone held
// sideways an admin's four buttons do not fit in that, so the ones left over
// start a second column to the left instead of sliding under the bar.
//
// The box itself lets clicks through: only the buttons in it are pressable.
export function CornerStack({ children }: { children: ReactNode }) {
    return (
        <div className="pointer-events-none fixed right-4 bottom-[calc(1rem+env(safe-area-inset-bottom))] z-40 flex max-h-[calc(100svh-6rem-env(safe-area-inset-bottom))] flex-col-reverse flex-wrap-reverse content-start gap-3 *:pointer-events-auto sm:right-6 sm:bottom-[calc(1.5rem+env(safe-area-inset-bottom))]">
            {children}
        </div>
    );
}
