"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";

// In the browser rather than with `redirect`, because a layout does not know which
// page it is on, and the person should come back to the one they wanted.
// The terms themselves stay readable before accepting them.
export function GoToWelcome() {
    const router = useRouter();
    const pathname = usePathname();

    useEffect(() => {
        if (pathname === "/terminos") return;
        const next = window.location.pathname + window.location.search;
        router.replace(`/bienvenida?next=${encodeURIComponent(next)}`);
    }, [pathname, router]);

    return null;
}
