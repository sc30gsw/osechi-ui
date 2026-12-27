import { describe, expect, test } from "vite-plus/test";
import {
  builtStableClass,
  libraryOutputs,
  renderBuilt,
} from "../../../packages/core/tests/built-library";
import { opened } from "#/tests/support/opening.ts";
import { inEveryEngine } from "#/tests/support/playground.ts";

const origin = "http://load-order.test";
const markup = [
  renderBuilt("Day", { date: "2026-02-03", selected: true }),
  renderBuilt("Day", { date: "2026-02-04", p: "md" }),
  renderBuilt("Day", { date: "2026-02-05", class: "own", selected: true }),
  renderBuilt("Day", { date: "2026-02-07", size: 50 }),
  renderBuilt("CloseButton", {}),
].join("");
const sheets = Object.fromEntries(
  libraryOutputs.map(({ folder, stylesheet }) => [`/${folder}.css`, stylesheet]),
);
const inOrder = Object.keys(sheets);
const orders: [string, string[]][] = [
  ["the core first", inOrder],
  ["the core last", inOrder.toReversed()],
];

inEveryEngine((browser) => {
  describe.each(orders)("with the stylesheets of the libraries linked, %s", (_, order) => {
    test("a Day reads the core's tokens, a size and a style prop outrank its look, and the page's own class outranks them all", async () => {
      const links = order.map((href) => `<link rel="stylesheet" href="${href}">`).join("");
      const html = `<!doctype html><html><head><style>.own{background-color:rgb(1, 2, 3)}</style>${links}</head><body>${markup}</body></html>`;
      const context = await browser().newContext();
      try {
        const page = await context.newPage();
        await page.route(`${origin}/**`, (route) => {
          const sheet = sheets[new URL(route.request().url()).pathname];
          return route.fulfill(
            sheet === undefined
              ? { contentType: "text/html", body: html }
              : { contentType: "text/css", body: sheet },
          );
        });
        await opened(page, origin, "load");
        const looks = await page
          .locator(`.${builtStableClass("Day", "root")}`)
          .evaluateAll((days) => {
            const probe = document.createElement("i");
            probe.style.backgroundColor = "var(--osechi-color-primary-6)";
            probe.style.paddingTop = "var(--osechi-spacing-md)";
            document.body.append(probe);
            const wanted = getComputedStyle(probe);
            const [selected, padded, own, sized] = days.map((day) => getComputedStyle(day));
            return {
              selectedIsPrimary: selected.backgroundColor === wanted.backgroundColor,
              width: selected.width,
              paddedByTheStyleProp: padded.paddingTop === wanted.paddingTop,
              padding: selected.paddingTop,
              ownBackground: own.backgroundColor,
              givenWidth: sized.width,
            };
          });

        expect(looks).toEqual({
          selectedIsPrimary: true,
          width: "36px",
          paddedByTheStyleProp: true,
          padding: "0px",
          ownBackground: "rgb(1, 2, 3)",
          givenWidth: "50px",
        });
      } finally {
        await context.close();
      }
    });
  });
});
