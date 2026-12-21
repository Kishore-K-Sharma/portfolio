# Portfolio UI checks

## Repeat the production checks

Install dependencies and browsers, then run the tests from the repository root.

```sh
npm ci
npx playwright install chromium firefox webkit
npm run lint
npm test
npm run build
npm run test:ui
```

The Playwright configuration starts a local production server on port 3217. To reuse a running preview, set `UI_BASE_URL=http://127.0.0.1:3217`. Use an isolated test environment. Contact validation exercises invalid values only.

The suite checks 12 representative routes at 320, 390, 768 and 1280 CSS pixels. It repeats the narrow layout at 200% root font size. Chromium runs axe-core in light and dark themes at mobile and desktop widths. Keyboard, motion, navigation, filtering, search, and form tests run in Chromium, Firefox and WebKit.

The screenshot baselines cover the mobile and desktop introduction in Chromium on macOS. Run `UI_VISUAL=1 npm run test:ui -- --project=chromium --grep "visual regression"` to compare. Inspect any difference before updating the baselines.

## Performance and discovery

Start the production preview with `npm run start -- --hostname 127.0.0.1 --port 3217`. Run `npm run audit:home` in a second terminal with Chrome installed. Open `test-results/lighthouse.html`. Run the audit separately from other tests to limit CPU contention.

The local configuration may use a localhost canonical origin. Check that the deployed BASE_URL points at the public site, including the sitemap and paginated writing URLs. Local previews skip Vercel scripts and placeholder analytics IDs. Repeat performance checks with the deployed integrations enabled.

## Manual acceptance

- Use a screen reader to check the skip link, headings, filters, dialog names, focus return, validation feedback and search result counts.
- Check keyboard-only operation in both themes. Confirm the fixed header does not cover focused elements at 200% and 400% browser zoom.
- Verify touch navigation and the onscreen keyboard on a physical phone. Test Safari on a real device in addition to automated WebKit coverage.
- Use a test mailbox and configured challenge widget for a successful contact submission. Verify pending, failure and retry behavior.
- Assess field LCP, INP and CLS with production traffic. Automated checks alone do not establish full WCAG conformance.
