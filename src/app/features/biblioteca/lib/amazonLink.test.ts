import { expect, test } from "vitest";
import { isAmazonLink } from "./amazonLink";

test.each([
    "https://www.amazon.com/dp/8437604184",
    "https://www.amazon.es/Don-Quijote/dp/8437604184?tag=nalu-21",
    "https://amazon.com.mx/dp/8437604184",
    "https://www.amazon.co.uk/dp/8437604184",
    "https://amzn.to/3abcDEF",
    "https://a.co/d/abc123",
])("%s is accepted", address => {
    expect(isAmazonLink(address)).toBe(true);
});

test.each([
    "www.amazon.com/dp/8437604184",
    "http://www.amazon.com/dp/8437604184",
    "https://amazon.com.evil.example/dp/1",
    "https://notamazon.com/dp/1",
    "javascript:alert(1)",
    "",
])("%s is refused", address => {
    expect(isAmazonLink(address)).toBe(false);
});
