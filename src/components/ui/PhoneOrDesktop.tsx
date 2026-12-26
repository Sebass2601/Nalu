"use client";

import { type ReactNode, useCallback, useState, useSyncExternalStore } from "react";

/**
 * A phone held upright: what gets the phone version of a page. The class names in
 * `PhoneOrDesktop` are the same test in CSS.
 */
export const MOBILE_PORTRAIT_QUERY = "(orientation: portrait) and (max-width: 767px)";
const PHONE_ONLY = "[@media(orientation:landscape),(min-width:768px)]:hidden";
const DESKTOP_ONLY = "hidden [@media(orientation:landscape),(min-width:768px)]:block";

/** Whether a media query matches, kept up to date. False on the server, which cannot know. */
export function useMediaQuery(query: string) {
    const subscribe = useCallback(
        (onChange: () => void) => {
            const list = window.matchMedia(query);
            list.addEventListener("change", onChange);
            return () => list.removeEventListener("change", onChange);
        },
        [query],
    );
    return useSyncExternalStore(
        subscribe,
        () => window.matchMedia(query).matches,
        () => false,
    );
}

const subscribeToNothing = () => () => {};

/**
 * `phone` on a phone held upright, `desktop` everywhere else (computers, tablets,
 * phones turned sideways).
 *
 * The server cannot tell which it is serving, so it sends both and CSS shows the
 * right one from the first paint. Once the page is running, the other is removed
 * outright rather than left hidden: each side has a loading curtain, and a hidden
 * one still holds back the popups that wait for curtains to clear. The phone side
 * stays once it has been shown, so turning the phone sideways and back does not
 * throw away what it downloaded.
 */
export function PhoneOrDesktop({ phone, desktop }: { phone: ReactNode; desktop: ReactNode }) {
    const hydrated = useSyncExternalStore(subscribeToNothing, () => true, () => false);
    const isPhone = useMediaQuery(MOBILE_PORTRAIT_QUERY);
    const [phoneShown, setPhoneShown] = useState(false);
    if (isPhone && !phoneShown) setPhoneShown(true);

    return (
        <>
            {(!hydrated || isPhone || phoneShown) && <div className={PHONE_ONLY}>{phone}</div>}
            {(!hydrated || !isPhone) && <div className={DESKTOP_ONLY}>{desktop}</div>}
        </>
    );
}
