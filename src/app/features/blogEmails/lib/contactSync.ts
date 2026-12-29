export type Subscriber = { email: string; token: string };
export type ResendContact = { id: string; email: string; unsubscribed: boolean };

// What it takes to make Resend's list match ours before a send.
//
// Our database decides who is subscribed, with one exception: a contact Resend
// marks as unsubscribed pressed the button Gmail and others show above an email,
// and that news reaches us only here. We never set that mark ourselves — people
// who leave through our site are removed from the list — so it always means that.
export function planContactSync(contacts: ResendContact[], subscribers: Subscriber[]) {
    const declined = new Set(
        contacts.filter(contact => contact.unsubscribed).map(contact => contact.email.toLowerCase())
    );
    const wanted = subscribers.filter(({ email }) => !declined.has(email.toLowerCase()));
    const wantedEmails = new Set(wanted.map(({ email }) => email.toLowerCase()));
    const listed = new Set(contacts.map(contact => contact.email.toLowerCase()));

    return {
        declined: [...declined],
        remove: contacts.filter(contact => !wantedEmails.has(contact.email.toLowerCase())),
        add: wanted.filter(({ email }) => !listed.has(email.toLowerCase())),
        total: wanted.length,
    };
}
