// Amazon's shops (amazon.com, amazon.es, amazon.com.mx, amazon.co.uk...) and the
// short addresses its "share" button gives.
const AMAZON = /^(www\.|m\.)?amazon\.(com|[a-z]{2}|com?\.[a-z]{2})$/;
const SHORT = /^(a\.co|amzn\.(to|com|eu|asia))$/;

/** Whether an address is a secure link to Amazon, which is what its button promises. */
export function isAmazonLink(address: string) {
    if (!URL.canParse(address)) return false;
    const { protocol, hostname } = new URL(address);
    return protocol === "https:" && (AMAZON.test(hostname) || SHORT.test(hostname));
}
