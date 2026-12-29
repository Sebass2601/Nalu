import { getCurrentUser } from "../../users/actions/currentUser";
import { GoToWelcome } from "./GoToWelcome";

// New Google accounts land on /bienvenida by themselves (`newUser` in auth.ts).
// This is for whoever left that page without answering and came back later.
export async function TermsGate() {
    const { user } = await getCurrentUser({ withFullUser: true });
    if (user == null || !("termsAcceptedAt" in user) || user.termsAcceptedAt != null) {
        return null;
    }

    return <GoToWelcome />;
}
