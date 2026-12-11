import { NextResponse, type NextRequest } from "next/server";
import { redeemEmailVerification } from "@/app/features/users/db/emailVerification";
import { VERIFY_PAGE_PATH } from "@/app/features/users/lib/emailVerification";

// The door the "confirm your email" link opens: /verificar-email/enlace?token=…
//
// Unlike the password-reset link, there is nothing left for the person to do
// once they arrive, so the key is spent right here and the browser is sent on
// to a page that only says how it went. That page's URL carries no key, so the
// Google Analytics tag on it never sees one.
//
// A GET that changes something is normally a smell: mail scanners that open
// every link to check it for malware will "click" this one. That is accepted
// here because all a click proves is access to the inbox the link was sent to —
// which is precisely what is being confirmed — and because a reset link, where
// a premature click would matter, is built the other way round.
export async function GET(request: NextRequest) {
    const token = request.nextUrl.searchParams.get("token");
    const confirmed = token != null && token.length > 0 && (await redeemEmailVerification(token));

    // A relative Location, for the reason given in the reset link's route:
    // behind the proxy, `request.url` names the container's own socket.
    return new NextResponse(null, {
        status: 303,
        headers: {
            Location: `${VERIFY_PAGE_PATH}?estado=${confirmed ? "ok" : "invalido"}`,
            "Cache-Control": "no-store",
            "Referrer-Policy": "no-referrer",
        },
    });
}
