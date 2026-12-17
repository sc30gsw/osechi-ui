import { expect, test } from "vite-plus/test";
import { type CheckoutProbe, reviewCheckoutReport } from "#/scripts/review-checkout.ts";

const engines = [
  { name: "chromium", executable: "/browsers/chromium/chrome", present: true },
  { name: "firefox", executable: "/browsers/firefox/firefox", present: true },
  { name: "webkit", executable: "/browsers/webkit/pw_run.sh", present: true },
];
const ready: CheckoutProbe = {
  head: "77347b33",
  directory: "/work/review-77347b33",
  install: { ok: true },
  node: { running: "26.15.0", range: ">=26.14.0" },
  engines: { listed: engines },
};

test(
  "review-checkout passes a checkout with its dependencies, an accepted Node and every engine, and names each miss otherwise",
  { tags: ["rule:review-checkout-names-misses"] },
  () => {
    expect(reviewCheckoutReport(ready)).toEqual({
      lines: [
        "Checkout of 77347b33 at /work/review-77347b33",
        "Dependencies: installed",
        "Node 26.15.0, engines.node >=26.14.0",
        "chromium: /browsers/chromium/chrome",
        "firefox: /browsers/firefox/firefox",
        "webkit: /browsers/webkit/pw_run.sh",
      ],
      problems: [],
    });

    const roundOneOfP305 = reviewCheckoutReport({
      ...ready,
      install: { ok: false, output: "no node_modules after the install" },
    });
    expect(roundOneOfP305.problems).toEqual([
      "pnpm install --frozen-lockfile failed in /work/review-77347b33: no node_modules after the install",
    ]);

    expect(
      reviewCheckoutReport({ ...ready, node: { running: "24.11.0", range: ">=26.14.0" } }).problems,
    ).toEqual([
      "Node 24.11.0 runs, and engines.node at 77347b33 asks for >=26.14.0. Put a Node that >=26.14.0 accepts first on PATH.",
    ]);
    expect(
      reviewCheckoutReport({ ...ready, node: { running: "26.15.0", range: undefined } }).problems,
    ).toEqual([
      "package.json at 77347b33 sets no engines.node, so no Node version can be checked.",
    ]);

    const onlyChromium = reviewCheckoutReport({
      ...ready,
      engines: {
        listed: engines.map((engine) => ({
          ...engine,
          present: engine.name === "chromium",
        })),
      },
    });
    expect(onlyChromium.lines).toContain(
      "webkit: missing, Playwright looks for /browsers/webkit/pw_run.sh",
    );
    expect(onlyChromium.problems).toEqual(
      ["firefox", "webkit"].map(
        (name) =>
          `${name} is not installed, so a review here cannot run its tests. Name it as missing in the reviewer's brief, or review where it is installed.`,
      ),
    );

    expect(
      reviewCheckoutReport({ ...ready, engines: { unread: "Cannot find package 'playwright'" } })
        .problems,
    ).toEqual([
      "Playwright's browser paths could not be read in /work/review-77347b33: Cannot find package 'playwright'",
    ]);
  },
);
