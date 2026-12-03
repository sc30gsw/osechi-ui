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

type StackInspection = {
  direction: string;
  rowGap: string;
  align: string;
  secondBelowFirst: boolean;
  centredRowGap: string;
  centredAlign: string;
};

function inspectStackNumbered(request: string[]): StackInspection {
  const [attribute, firstNumber, secondNumber, centredNumber] = request;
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
  const first = numbered(firstNumber);
  const second = numbered(secondNumber);
  const centredContent = numbered(centredNumber);
  const stack = first.parentElement;
  const centred = centredContent.parentElement;
  if (stack === null || centred === null) throw new Error("a stack child has no parent.");
  const firstBox = first.getBoundingClientRect();
  const secondBox = second.getBoundingClientRect();
  return {
    direction: getComputedStyle(stack).getPropertyValue("flex-direction"),
    rowGap: getComputedStyle(stack).getPropertyValue("row-gap"),
    align: getComputedStyle(stack).getPropertyValue("align-items"),
    secondBelowFirst: secondBox.top >= firstBox.bottom,
    centredRowGap: getComputedStyle(centred).getPropertyValue("row-gap"),
    centredAlign: getComputedStyle(centred).getPropertyValue("align-items"),
  };
}

type GroupInspection = {
  direction: string;
  wrap: string;
  columnGap: string;
  align: string;
  grow: string | null;
  widths: number[];
  flexGrow: string;
  wideMaxWidth: string;
  wideWidth: number;
  shortWidth: number;
};

function inspectGroupNumbered(request: string[]): GroupInspection {
  const [
    attribute,
    firstNumber,
    growOneNumber,
    growTwoNumber,
    growThreeNumber,
    wideNumber,
    shortNumber,
  ] = request;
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
  const first = numbered(firstNumber);
  const growOne = numbered(growOneNumber);
  const growing = [growOne, numbered(growTwoNumber), numbered(growThreeNumber)];
  const wide = numbered(wideNumber);
  const short = numbered(shortNumber);
  const group = first.parentElement;
  const growingGroup = growOne.parentElement;
  if (group === null || growingGroup === null) throw new Error("a group child has no parent.");
  return {
    direction: getComputedStyle(group).getPropertyValue("flex-direction"),
    wrap: getComputedStyle(group).getPropertyValue("flex-wrap"),
    columnGap: getComputedStyle(group).getPropertyValue("column-gap"),
    align: getComputedStyle(group).getPropertyValue("align-items"),
    grow: growingGroup.getAttribute("data-grow"),
    widths: growing.map((element) => element.getBoundingClientRect().width),
    flexGrow: getComputedStyle(growOne).getPropertyValue("flex-grow"),
    wideMaxWidth: getComputedStyle(wide).getPropertyValue("max-width"),
    wideWidth: wide.getBoundingClientRect().width,
    shortWidth: short.getBoundingClientRect().width,
  };
}

type FlexInspection = {
  display: string;
  direction: string;
  columnGap: string;
  rowGap: string;
  align: string;
  justify: string;
  wrap: string;
  listDisplay: string;
  listColumnGap: string;
};

function inspectFlexNumbered(request: string[]): FlexInspection {
  const [attribute, flexNumber, listNumber] = request;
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
  const first = numbered(flexNumber);
  const list = numbered(listNumber);
  const flex = first.parentElement;
  if (flex === null) throw new Error("the flex child has no parent.");
  return {
    display: getComputedStyle(flex).getPropertyValue("display"),
    direction: getComputedStyle(flex).getPropertyValue("flex-direction"),
    columnGap: getComputedStyle(flex).getPropertyValue("column-gap"),
    rowGap: getComputedStyle(flex).getPropertyValue("row-gap"),
    align: getComputedStyle(flex).getPropertyValue("align-items"),
    justify: getComputedStyle(flex).getPropertyValue("justify-content"),
    wrap: getComputedStyle(flex).getPropertyValue("flex-wrap"),
    listDisplay: getComputedStyle(list).getPropertyValue("display"),
    listColumnGap: getComputedStyle(list).getPropertyValue("column-gap"),
  };
}

type ContainerInspection = {
  plainMaxWidth: string;
  plainPaddingLeft: string;
  plainCentred: boolean;
  plainStrategy: string | null;
  xsMaxWidth: string;
  fluidMaxWidth: string;
  fluid: string | null;
  gridDisplay: string;
  gridMaxWidth: string;
  middleVsBackWidth: number;
  breakoutVsGridWidth: number;
  backMaxWidth: string;
  backCentred: boolean;
};

function inspectContainerNumbered(request: string[]): ContainerInspection {
  const [attribute, plainNumber, xsNumber, fluidNumber, middleNumber, breakoutNumber, backNumber] =
    request;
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
  const parent = (number: string | undefined) => {
    const element = numbered(number).parentElement;
    if (element === null) throw new Error("a container child has no parent.");
    return element;
  };
  const plain = parent(plainNumber);
  const xs = parent(xsNumber);
  const fluid = parent(fluidNumber);
  const middleText = numbered(middleNumber);
  const grid = middleText.parentElement;
  const breakout = parent(breakoutNumber);
  const back = parent(backNumber);
  const outside = plain.parentElement;
  if (grid === null || outside === null) throw new Error("a container has no parent.");
  const centred = (outer: Element, inner: Element) => {
    const around = outer.getBoundingClientRect();
    const within = inner.getBoundingClientRect();
    return Math.abs(within.left - around.left - (around.right - within.right)) <= 1;
  };
  return {
    plainMaxWidth: getComputedStyle(plain).getPropertyValue("max-width"),
    plainPaddingLeft: getComputedStyle(plain).getPropertyValue("padding-left"),
    plainCentred: centred(outside, plain),
    plainStrategy: plain.getAttribute("data-strategy"),
    xsMaxWidth: getComputedStyle(xs).getPropertyValue("max-width"),
    fluidMaxWidth: getComputedStyle(fluid).getPropertyValue("max-width"),
    fluid: fluid.getAttribute("data-fluid"),
    gridDisplay: getComputedStyle(grid).getPropertyValue("display"),
    gridMaxWidth: getComputedStyle(grid).getPropertyValue("max-width"),
    middleVsBackWidth: Math.abs(
      middleText.getBoundingClientRect().width - back.getBoundingClientRect().width,
    ),
    breakoutVsGridWidth: Math.abs(
      breakout.getBoundingClientRect().width - grid.getBoundingClientRect().width,
    ),
    backMaxWidth: getComputedStyle(back).getPropertyValue("max-width"),
    backCentred: centred(grid, back),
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

    test(`${label} with scripts on, a Stack lays its children out in a column with the md gap, or the gap and alignment it is given`, async ({
      browser,
      expected,
      hydrated,
      screen,
    }) => {
      await browser.setViewport({ width, height: viewportHeight });
      const inspection = await evaluateThroughTheNumbers(
        hydrated,
        [
          located(screen, { role: "button", name: "First in the stack" }),
          located(screen, { role: "button", name: "Second in the stack" }),
          located(screen, { text: "Top of the centred stack" }),
        ],
        inspectStackNumbered,
      );

      expect(inspection.direction).toBe("column");
      expect(inspection.rowGap).toBe(expected("--solix-spacing-md"));
      expect(inspection.align).toBe("stretch");
      expect(inspection.secondBelowFirst).toBe(true);
      expect(inspection.centredRowGap).toBe(expected("--solix-spacing-xl"));
      expect(inspection.centredAlign).toBe("center");
    });

    test(`${label} with scripts on, a Group lays its children out in a wrapping row with the md gap, and with grow gives each an equal share, or lets one take more when preventGrowOverflow is false`, async ({
      browser,
      expected,
      hydrated,
      screen,
    }) => {
      await browser.setViewport({ width, height: viewportHeight });
      const inspection = await evaluateThroughTheNumbers(
        hydrated,
        [
          located(screen, { role: "button", name: "First in the group" }),
          located(screen, { role: "button", name: "Grows" }),
          located(screen, { role: "button", name: "Grows too" }),
          located(screen, { role: "button", name: "Grows as well" }),
          located(screen, {
            role: "button",
            name: "A label wide enough to take more than its share of the row",
          }),
          located(screen, { role: "button", name: "Short" }),
        ],
        inspectGroupNumbered,
      );

      expect(inspection.direction).toBe("row");
      expect(inspection.wrap).toBe("wrap");
      expect(inspection.columnGap).toBe(expected("--solix-spacing-md"));
      expect(inspection.align).toBe("center");
      expect(inspection.grow).toBe("true");
      expect(
        Math.max(...inspection.widths) - Math.min(...inspection.widths),
        "each growing child takes the same share of the row",
      ).toBeLessThanOrEqual(1);
      expect(inspection.flexGrow).toBe("1");
      expect(inspection.wideMaxWidth).toBe("none");
      expect(inspection.wideWidth > inspection.shortWidth + 1).toBe(true);
    });

    test(`${label} with scripts on, a Flex sets each flexbox property it is given, switches the responsive ones at md, keeps rowGap over gap, and renders the element component names`, async ({
      browser,
      expected,
      hydrated,
      screen,
    }) => {
      await browser.setViewport({ width, height: viewportHeight });
      const inspection = await evaluateThroughTheNumbers(
        hydrated,
        [
          located(screen, { role: "button", name: "First in the flex" }),
          located(screen, { role: "list", name: "Flex list" }),
        ],
        inspectFlexNumbered,
      );

      expect(inspection.display).toBe("flex");
      expect(inspection.direction).toBe(fromMd ? "row" : "column");
      expect(inspection.columnGap).toBe(
        expected(fromMd ? "--solix-spacing-xl" : "--solix-spacing-xs"),
      );
      expect(inspection.rowGap, "rowGap, a longhand, beats gap at md").toBe(
        expected("--solix-spacing-sm"),
      );
      expect(inspection.align).toBe("center");
      expect(inspection.justify).toBe("space-between");
      expect(inspection.wrap).toBe("wrap");
      expect(inspection.listDisplay).toBe("flex");
      expect(inspection.listColumnGap).toBe(expected("--solix-spacing-lg"));
    });

    test(`${label} with scripts on, a Container centres its content up to its size, takes the whole width when fluid, and with the grid strategy puts its children in a middle column that a breakout child leaves`, async ({
      browser,
      expected,
      hydrated,
      screen,
    }) => {
      await browser.setViewport({ width, height: viewportHeight });
      const inspection = await evaluateThroughTheNumbers(
        hydrated,
        [
          located(screen, { text: "Inside the default container" }),
          located(screen, { text: "Inside the extra small container" }),
          located(screen, { text: "Inside the fluid container" }),
          located(screen, { text: "In the middle column of the grid container" }),
          located(screen, { text: "Breaks out of the grid container" }),
          located(screen, { text: "Back to the width of the grid container" }),
        ],
        inspectContainerNumbered,
      );

      expect(inspection.plainMaxWidth).toBe(expected("--solix-container-size-md"));
      expect(inspection.plainPaddingLeft).toBe(expected("--solix-spacing-md"));
      expect(inspection.plainCentred).toBe(true);
      expect(inspection.plainStrategy).toBe("block");
      expect(inspection.xsMaxWidth).toBe(expected("--solix-container-size-xs"));
      expect(inspection.fluidMaxWidth).toBe("100%");
      expect(inspection.fluid).toBe("true");
      expect(inspection.gridDisplay).toBe("grid");
      expect(inspection.gridMaxWidth).toBe("none");
      expect(
        inspection.middleVsBackWidth,
        "a child of the grid takes the middle column, as wide as the size",
      ).toBeLessThanOrEqual(1);
      expect(
        inspection.breakoutVsGridWidth,
        "a breakout child spans the whole grid",
      ).toBeLessThanOrEqual(1);
      expect(inspection.backMaxWidth).toBe(expected("--solix-container-size-xs"));
      expect(inspection.backCentred).toBe(true);
    });
  }
});
