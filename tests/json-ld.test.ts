import { describe, expect, it } from "vitest";
import { safeJsonLd } from "@/lib/json-ld";

// safeJsonLd output goes straight into a <script> tag via
// dangerouslySetInnerHTML, so it must survive hostile string content.
describe("safeJsonLd", () => {
  it("escapes a closing script tag so the block cannot be terminated early", () => {
    const out = safeJsonLd({ name: "</script><script>alert(1)</script>" });
    expect(out).not.toContain("</script>");
    expect(out).toContain("\\u003c");
  });

  it("escapes angle brackets and ampersands", () => {
    const out = safeJsonLd({ a: "<", b: ">", c: "&" });
    expect(out).toContain("\\u003c");
    expect(out).toContain("\\u003e");
    expect(out).toContain("\\u0026");
  });

  it("escapes U+2028 / U+2029, which JSON allows but JS treats as line breaks", () => {
    const out = safeJsonLd({ a: `x${String.fromCharCode(0x2028)}y${String.fromCharCode(0x2029)}z` });
    expect(out).toContain("\\u2028");
    expect(out).toContain("\\u2029");
    expect(out).not.toContain(String.fromCharCode(0x2028));
    expect(out).not.toContain(String.fromCharCode(0x2029));
  });

  it("still parses back to the original value", () => {
    const value = { name: "Kishore K Sharma", tricky: "</script> & <b>" };
    expect(JSON.parse(safeJsonLd(value))).toEqual(value);
  });
});
