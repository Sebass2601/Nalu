import { getCurrentUser } from "../actions/currentUser";
import { VerifyEmailReminderBar } from "./VerifyEmailReminderBar";

// The soft half of email confirmation: a signed-in member whose address is not
// confirmed yet gets a small reminder, and nothing else changes for them.
//
// Reads the same per-request user the navbar does — `getCurrentUser` is
// wrapped in React's `cache`, so this adds no second query.
export async function VerifyEmailReminder() {
    const { user } = await getCurrentUser({ withFullUser: true });
    if (user == null || !("emailVerified" in user) || user.emailVerified != null) {
        return null;
    }

    return <VerifyEmailReminderBar email={user.email} />;
}
