import { describe, expect, it } from "vitest";
import { planContactSync } from "./contactSync";

const contact = (email: string, unsubscribed = false) => ({ id: `id-${email}`, email, unsubscribed });
const subscriber = (email: string) => ({ email, token: `token-${email}` });

describe("planContactSync", () => {
    it("adds the subscribers Resend does not have yet", () => {
        const plan = planContactSync([contact("ana@x.com")], [subscriber("ana@x.com"), subscriber("leo@x.com")]);

        expect(plan.add).toEqual([subscriber("leo@x.com")]);
        expect(plan.remove).toEqual([]);
        expect(plan.total).toBe(2);
    });

    it("removes whoever turned the emails off on our site", () => {
        const plan = planContactSync([contact("ana@x.com"), contact("leo@x.com")], [subscriber("ana@x.com")]);

        expect(plan.remove).toEqual([contact("leo@x.com")]);
        expect(plan.declined).toEqual([]);
    });

    it("respects someone who unsubscribed from their mail app, though we have them as subscribed", () => {
        const plan = planContactSync([contact("ana@x.com", true)], [subscriber("ana@x.com")]);

        expect(plan.declined).toEqual(["ana@x.com"]);
        expect(plan.remove).toHaveLength(1);
        expect(plan.add).toEqual([]);
        expect(plan.total).toBe(0);
    });

    it("treats capitals in an address as the same address", () => {
        const plan = planContactSync([contact("ana@x.com")], [subscriber("Ana@X.com")]);

        expect(plan.add).toEqual([]);
        expect(plan.remove).toEqual([]);
    });
});
