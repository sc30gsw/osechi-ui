import { describe, test, expect } from "vite-plus/test";
import { builtStylesheet } from "../../../packages/core/tests/built-library";
import {
  expectHalfARow,
  halfColumnMarkup,
  onHalfColumnPage,
  pageWith,
} from "#/tests/support/half-column.ts";
import { inEveryEngine } from "#/tests/support/playground.ts";

const files = { "/styles.css": builtStylesheet };
const linked = `<link rel="stylesheet" href="/styles.css">`;
const importedIntoALayer = `<style>@import url("/styles.css") layer(vendor);</style>`;
const markup = halfColumnMarkup();

const pages: [where: string, html: string][] = [
  ["linked in the head", pageWith(markup, linked, "in the head")],
  [
    "linked after the markup, as a page that streams its styles does",
    pageWith(markup, linked, "after the markup"),
  ],
  [
    "imported into a consumer's own layer after the markup",
    pageWith(markup, importedIntoALayer, "after the markup"),
  ],
];

const themedSpacing = "7px";
const appsSpacing = "4px";
const themed = halfColumnMarkup({ spacing: { md: themedSpacing } });

inEveryEngine((browser) => {
  describe.each(pages)("with the library's stylesheet %s", (_, html) => {
    test(
      "a column a container query gives 6 of 12 takes about half its row, so the query's rule, outside every layer, outranks the column's own default",
      { tags: ["rule:style-component-renders-carries"] },
      async () => {
        expectHalfARow(await onHalfColumnPage(browser(), html, files, async ({ share }) => share));
      },
    );
  });

  test(
    "an unlayered rule of the app's own on the provider's selector beats the provider's theme, which beats the library's default",
    { tags: ["rule:osechiprovider-writes-generated"] },
    async () => {
      const own = `<style>:root{--osechi-spacing-md:${appsSpacing}}</style>`;
      const read = (html: string) =>
        onHalfColumnPage(browser(), html, files, ({ token }) => token("--osechi-spacing-md"));

      expect(await read(pageWith(themed, linked, "after the markup"))).toBe(themedSpacing);
      expect(await read(pageWith(themed, linked, "after the markup", own))).toBe(appsSpacing);
    },
  );
});
