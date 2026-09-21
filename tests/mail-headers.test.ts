import { describe, expect, it } from "vitest";
import { stripHeaderNewlines } from "@/lib/mail-headers";

// The submitter's name is interpolated into the Subject header. Header fields
// are line-delimited, so an un-stripped CR/LF lets the sender append headers
// of their own (Bcc:, Reply-To:, …) to the outgoing message.
describe("stripHeaderNewlines", () => {
  it.each([
    ["Bob\r\nBcc: victim@example.com", "Bob Bcc: victim@example.com"],
    ["Bob\nBcc: victim@example.com", "Bob Bcc: victim@example.com"],
    ["Bob\rBcc: victim@example.com", "Bob Bcc: victim@example.com"],
    ["Bob\r\n\r\n\r\nBcc: x", "Bob Bcc: x"],
  ])("collapses newlines in %j", (input, expected) => {
    expect(stripHeaderNewlines(input)).toBe(expected);
  });

  it("leaves no CR or LF in the output", () => {
    expect(stripHeaderNewlines("a\r\nb\nc\rd")).not.toMatch(/[\r\n]/);
  });

  it("trims surrounding whitespace", () => {
    expect(stripHeaderNewlines("  Kishore  ")).toBe("Kishore");
  });

  it("passes an ordinary name through unchanged", () => {
    expect(stripHeaderNewlines("Kishore K Sharma")).toBe("Kishore K Sharma");
  });
});
