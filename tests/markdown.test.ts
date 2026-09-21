import { describe, expect, it } from "vitest";
import { renderMarkdown } from "@/lib/markdown";

// The markdown pipeline is the one place where file content becomes raw HTML
// injected via dangerouslySetInnerHTML. These tests pin the sanitizer's
// behaviour so a future config change can't silently widen it.
describe("renderMarkdown sanitization", () => {
  it("strips script tags", async () => {
    const html = await renderMarkdown('<script>alert("xss")</script>\n\nHello.');
    expect(html).not.toContain("<script");
    expect(html).not.toContain("alert(");
  });

  it("strips inline event handlers", async () => {
    const html = await renderMarkdown('<img src="x" onerror="alert(1)">');
    expect(html).not.toContain("onerror");
  });

  it("drops javascript: links", async () => {
    const html = await renderMarkdown("[click](javascript:alert(1))");
    expect(html).not.toContain("javascript:");
  });

  it("rewrites a javascript: image src to #", async () => {
    const html = await renderMarkdown("![alt](javascript:alert(1))");
    expect(html).not.toContain("javascript:");
    expect(html).toContain('src="#"');
  });

  it("escapes quotes in image alt text so the attribute cannot be broken out of", async () => {
    const html = await renderMarkdown('![" onerror="alert(1)](/a.png)');
    // The payload survives as inert text inside alt; what matters is that its
    // quotes are entity-encoded, so `onerror` never becomes its own attribute.
    expect(html).toContain("&quot;");
    expect(html).not.toMatch(/"\s*onerror\s*=/);
  });

  it("keeps iframes out even though frames are never authored", async () => {
    const html = await renderMarkdown('<iframe src="https://evil.test"></iframe>');
    expect(html).not.toContain("<iframe");
  });

  it("allows ordinary formatting through", async () => {
    const html = await renderMarkdown("# Title\n\nSome **bold** text and a [link](https://example.com).");
    expect(html).toContain("<h1>Title</h1>");
    expect(html).toContain("<strong>bold</strong>");
    expect(html).toContain('href="https://example.com"');
  });

  it("renders images as figures with a caption from the title syntax", async () => {
    const html = await renderMarkdown('![alt](/diagram.svg "A caption")');
    expect(html).toContain("<figure>");
    expect(html).toContain("<figcaption>A caption</figcaption>");
    expect(html).toContain('loading="lazy"');
  });

  it("escapes HTML inside a figure caption", async () => {
    const html = await renderMarkdown('![alt](/d.svg "<b>not bold</b>")');
    expect(html).toContain("&lt;b&gt;");
    expect(html).not.toContain("<b>not bold</b>");
  });

  it("highlights fenced code and preserves shiki dual-theme custom properties", async () => {
    const html = await renderMarkdown("```ts\nconst a: number = 1;\n```");
    expect(html).toContain("--shiki-light");
    expect(html).toContain("--shiki-dark");
  });

  it("falls back to plain text for an unknown language instead of throwing", async () => {
    const html = await renderMarkdown("```notalanguage\nhello\n```");
    expect(html).toContain("hello");
  });

  it("returns an identical result on a cache hit", async () => {
    const source = "## Cached\n\nSame input, same output.";
    const [first, second] = await Promise.all([renderMarkdown(source), renderMarkdown(source)]);
    expect(first).toBe(second);
  });
});
