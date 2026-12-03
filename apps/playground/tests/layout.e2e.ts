import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { breakpointWidths } from "../../../packages/core/src/style-prop-table.ts";
import { located, test } from "#/tests/support/e2e-playground.ts";
import { evaluateThroughTheNumbers } from "#/tests/support/targets.ts";

const pixelsPerMediaQueryEm = 16;
const mdBreakpointInPixels = Number.parseFloat(breakpointWidths.md) * pixelsPerMediaQueryEm;
const viewportHeight = 800;

const viewports: [label: string, width: number, fromMd: boolean][] = [
  ["one pixel below the md breakpoint", mdBreakpointInPixels - 1, false],
  ["at the md breakpoint", mdBreakpointInPixels, true],
];

type SpaceInspection = {
  above: string;
  before: string;
  pinned: string;
  blankMih: string;
  mihFromMd: string;
  mihOverH: string;
  miwFromMd: string;
};

function inspectSpacesNumbered(request: string[]): SpaceInspection {
  const [attribute, ...numbers] = request;
  const element = (index: number) => {
    const number = numbers[index] ?? "";
    const find = (root: Document | ShadowRoot): Element | null => {
      const here = root.querySelector(`[${attribute}="${number}"]`);
      if (here !== null) return here;
      for (const item of root.querySelectorAll("*")) {
        const inside = item.shadowRoot === null ? null : find(item.shadowRoot);
        if (inside !== null) return inside;
      }
      return null;
    };
    const found = find(document);
    if (found === null) throw new Error(`no element carries ${attribute}="${number}".`);
    return found;
  };
  const after = (index: number) => {
    const found = element(index).nextElementSibling;
    if (found === null) throw new Error("the label has no following sibling.");
    return found;
  };
  const style = (index: number, property: string) =>
    getComputedStyle(after(index)).getPropertyValue(property);
  return {
    above: style(0, "min-height"),
    before: style(1, "min-width"),
    pinned: style(2, "min-height"),
    blankMih: style(3, "min-height"),
    mihFromMd: style(4, "min-height"),
    mihOverH: style(5, "min-height"),
    miwFromMd: style(6, "min-width"),
  };
}

type CenterInspection = {
  display: string;
  centred: boolean;
  linkDisplay: string;
  href: string | null;
};

function inspectCenterNumbered(request: string[]): CenterInspection {
  const [attribute, contentNumber, linkNumber] = request;
  const numbered = (number: string | undefined) => {
    const wanted = number ?? "";
    const find = (root: Document | ShadowRoot): Element | null => {
      const here = root.querySelector(`[${attribute}="${wanted}"]`);
      if (here !== null) return here;
      for (const item of root.querySelectorAll("*")) {
        const inside = item.shadowRoot === null ? null : find(item.shadowRoot);
        if (inside !== null) return inside;
      }
      return null;
    };
    const found = find(document);
    if (found === null) throw new Error(`no element carries ${attribute}="${wanted}".`);
    return found;
  };
  const content = numbered(contentNumber);
  const link = numbered(linkNumber);
  const center = content.parentElement;
  if (center === null) throw new Error("the centered content has no parent.");
  const around = center.getBoundingClientRect();
  const within = content.getBoundingClientRect();
  const even = (before: number, after: number) => Math.abs(before - after) <= 1;
  return {
    display: getComputedStyle(center).getPropertyValue("display"),
    centred:
      even(within.left - around.left, around.right - within.right) &&
      even(within.top - around.top, around.bottom - within.bottom),
    linkDisplay: getComputedStyle(link).getPropertyValue("display"),
    href: link.getAttribute("href"),
  };
}

describe("layout", { tags: ["ported"] }, () => {
  for (const [label, width, fromMd] of viewports) {
    test(`${label} with scripts on, a Space keeps the height and width it is given as its minimum, unless mih or miw replaces it`, async ({
      browser,
      expected,
      hydrated,
      screen,
    }) => {
      await browser.setViewport({ width, height: viewportHeight });
      const inspection = await evaluateThroughTheNumbers(
        hydrated,
        [
          located(screen, { text: "Above the space" }),
          located(screen, { text: "Before the space" }),
          located(screen, { text: "Above the pinned space" }),
          located(screen, { text: "Above the space with a blank mih" }),
          located(screen, { text: "Above the space with mih from md" }),
          located(screen, { text: "Above the space with mih from md over h from lg" }),
          located(screen, { text: "Before the space with miw from md" }),
        ],
        inspectSpacesNumbered,
      );

      expect(inspection.above, "the minimum height follows h at each breakpoint").toBe(
        expected(fromMd ? "--solix-spacing-xl" : "--solix-spacing-md"),
      );
      expect(inspection.before, "the minimum width follows w, so a flex row cannot shrink it").toBe(
        expected("--solix-spacing-lg"),
      );
      expect(inspection.pinned, "mih replaces h as the minimum height").toBe(
        expected("--solix-spacing-xs"),
      );
      expect(inspection.blankMih, "a blank mih leaves h as the minimum height").toBe(
        expected("--solix-spacing-xl"),
      );
      expect(
        inspection.mihFromMd,
        "h is the minimum height below the breakpoint mih names, and mih from it up",
      ).toBe(expected(fromMd ? "--solix-spacing-xs" : "--solix-spacing-xl"));
      expect(inspection.mihOverH, "mih from md holds over an h that changes at lg").toBe(
        expected(fromMd ? "--solix-spacing-xs" : "--solix-spacing-md"),
      );
      expect(
        inspection.miwFromMd,
        "w is the minimum width below the breakpoint miw names, and miw from it up",
      ).toBe(expected(fromMd ? "--solix-spacing-xs" : "--solix-spacing-lg"));
    });

    test(`${label} with scripts on, a Center puts its content in its middle, and an inline Center is an inline flex container that component makes a link`, async ({
      browser,
      hydrated,
      screen,
    }) => {
      await browser.setViewport({ width, height: viewportHeight });
      const inspection = await evaluateThroughTheNumbers(
        hydrated,
        [
          located(screen, { text: "Centered content" }),
          located(screen, { role: "link", name: "Inline centered link" }),
        ],
        inspectCenterNumbered,
      );

      expect(inspection.display).toBe("flex");
      expect(inspection.centred, "the content's margins to each edge are even").toBe(true);
      expect(inspection.linkDisplay).toBe("inline-flex");
      expect(inspection.href).toBe("#center");
    });
  }
});
