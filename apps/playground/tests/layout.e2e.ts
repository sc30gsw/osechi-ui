import { describe } from "@e2e-dev/web";
import { expect, type Screen } from "e2e";
import { breakpointWidths, libraryStyleMark } from "../../../packages/core/src/style-prop-table.ts";
import type { Expected } from "../../../scripts/expected-values.ts";
import { located, test } from "#/tests/support/e2e-playground.ts";
import { expectTheBoxCascade } from "#/tests/support/box-cascade-e2e.ts";
import { evaluateThroughTheNumbers } from "#/tests/support/targets.ts";

const pixelsPerMediaQueryEm = 16;
const mdBreakpointInPixels = Number.parseFloat(breakpointWidths.md) * pixelsPerMediaQueryEm;
const lgBreakpointInPixels = Number.parseFloat(breakpointWidths.lg) * pixelsPerMediaQueryEm;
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

type SimpleGridInspection = {
  mediaDisplay: string;
  mediaColumns: number;
  mediaColumnGap: string;
  mediaRowGap: string;
  narrowColumns: number;
  wideColumns: number;
  nestedColumns: number;
  pastMdColumns: number;
  largerTypeColumns: number;
  shortMdColumns: number;
  narrowRowGap: string;
  autoCellWidth: number;
  filledColumns: number;
};

function inspectSimpleGridNumbered(request: string[]): SimpleGridInspection {
  const [
    attribute,
    mediaNumber,
    narrowNumber,
    wideNumber,
    nestedNumber,
    pastMdNumber,
    largerTypeNumber,
    shortMdNumber,
    autoNumber,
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
  const around = (number: string | undefined) => {
    const element = numbered(number).parentElement;
    if (element === null) throw new Error("a grid cell has no parent.");
    return element;
  };
  const columns = (grid: Element) =>
    getComputedStyle(grid).gridTemplateColumns.split(" ").filter(Boolean).length;
  const media = around(mediaNumber);
  const narrow = around(narrowNumber);
  const filled = around(autoNumber);
  return {
    mediaDisplay: getComputedStyle(media).getPropertyValue("display"),
    mediaColumns: columns(media),
    mediaColumnGap: getComputedStyle(media).getPropertyValue("column-gap"),
    mediaRowGap: getComputedStyle(media).getPropertyValue("row-gap"),
    narrowColumns: columns(narrow),
    wideColumns: columns(around(wideNumber)),
    nestedColumns: columns(around(nestedNumber)),
    pastMdColumns: columns(around(pastMdNumber)),
    largerTypeColumns: columns(around(largerTypeNumber)),
    shortMdColumns: columns(around(shortMdNumber)),
    narrowRowGap: getComputedStyle(narrow).getPropertyValue("row-gap"),
    autoCellWidth: numbered(autoNumber).getBoundingClientRect().width,
    filledColumns: columns(filled),
  };
}

type RulesAround = { grid: number; columns: number };

type GridInspection = {
  halfColumnGap: string;
  halfWidth: number;
  halfExpected: number;
  thirdWidth: number;
  thirdExpected: number;
  offsetDistance: number;
  offsetExpected: number;
  orderedOneTop: number;
  orderedOneLeft: number;
  orderedTwoTop: number;
  orderedTwoLeft: number;
  contentWidth: string;
  contentGridWidth: string;
  contentFlexBasis: string;
  autoFlexGrow: string;
  tallWidth: number;
  tallExpected: number;
  tallTop: number;
  tallBottom: number;
  otherWidth: number;
  otherTop: number;
  otherBottom: number;
  grownJustify: string;
  grownRootOverflow: string;
  wideWidth: number;
  wideExpected: number;
  narrowWidth: number;
  narrowExpected: number;
  pastMdWidth: number;
  pastMdExpected: number;
  shortMdWidth: number;
  shortMdExpected: number;
  afterWidth: number;
  afterExpected: number;
  beforeWidth: number;
  beforeExpected: number;
  streamedWidth: number;
  streamedExpected: number;
  lastStreamedWidth: number;
  lastStreamedExpected: number;
  afterRules: RulesAround;
  beforeRules: RulesAround;
};

function inspectGridNumbered(request: string[]): GridInspection {
  const [
    attribute,
    halfNumber,
    thirdNumber,
    offsetNumber,
    orderedOneNumber,
    orderedTwoNumber,
    contentNumber,
    autoNumber,
    tallNumber,
    otherNumber,
    wideNumber,
    narrowNumber,
    pastMdNumber,
    shortMdNumber,
    afterNumber,
    beforeNumber,
    streamedNumber,
    lastStreamedNumber,
    halfSpanText,
    mark,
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
  const innerOf = (element: Element) => {
    const inner = element.parentElement;
    if (inner === null) throw new Error("a grid column has no parent.");
    return inner;
  };
  const spanWidth = (column: Element, span: number, columns: number) => {
    const inner = innerOf(column);
    const width = inner.getBoundingClientRect().width;
    const gap = Number.parseFloat(getComputedStyle(inner).columnGap);
    return ((width + gap) * span) / columns - gap;
  };
  const measured = (number: string | undefined, span: number, columns: number) => {
    const column = numbered(number);
    return {
      width: column.getBoundingClientRect().width,
      expected: spanWidth(column, span, columns),
    };
  };
  const half = numbered(halfNumber);
  const third = numbered(thirdNumber);
  const offset = numbered(offsetNumber);
  const orderedOne = numbered(orderedOneNumber);
  const orderedTwo = numbered(orderedTwoNumber);
  const content = numbered(contentNumber);
  const tall = numbered(tallNumber);
  const other = numbered(otherNumber);
  const grownInner = innerOf(tall);
  const grownRoot = grownInner.parentElement;
  if (grownRoot === null) throw new Error("the growing grid has no root.");
  const thirdBox = third.getBoundingClientRect();
  const offsetBox = offset.getBoundingClientRect();
  const orderedOneBox = orderedOne.getBoundingClientRect();
  const orderedTwoBox = orderedTwo.getBoundingClientRect();
  const tallBox = tall.getBoundingClientRect();
  const otherBox = other.getBoundingClientRect();
  const wide = measured(wideNumber, 6, 12);
  const narrow = measured(narrowNumber, 12, 12);
  const pastMd = measured(pastMdNumber, 6, 12);
  const shortMd = measured(shortMdNumber, 12, 12);
  const after = measured(afterNumber, 6, 12);
  const before = measured(beforeNumber, 6, 12);
  const streamed = measured(streamedNumber, 6, 12);
  const lastStreamed = measured(lastStreamedNumber, 6, 12);
  const rulesAround = (number: string | undefined) => {
    const inner = innerOf(numbered(number));
    const selector = `style[${mark ?? ""}]`;
    let grid = 0;
    for (
      let before = inner.parentElement?.parentElement?.previousElementSibling;
      before?.matches(selector);
      before = before.previousElementSibling
    ) {
      grid += 1;
    }
    return { grid, columns: inner.querySelectorAll(selector).length };
  };
  return {
    halfColumnGap: getComputedStyle(innerOf(half)).getPropertyValue("column-gap"),
    halfWidth: half.getBoundingClientRect().width,
    halfExpected: spanWidth(half, Number(halfSpanText), 12),
    thirdWidth: thirdBox.width,
    thirdExpected: spanWidth(third, 4, 12),
    offsetDistance: offsetBox.left - (thirdBox.left + thirdBox.width),
    offsetExpected:
      spanWidth(third, 4, 12) + 2 * Number.parseFloat(getComputedStyle(innerOf(third)).columnGap),
    orderedOneTop: orderedOneBox.top,
    orderedOneLeft: orderedOneBox.left,
    orderedTwoTop: orderedTwoBox.top,
    orderedTwoLeft: orderedTwoBox.left,
    contentWidth: getComputedStyle(content).getPropertyValue("width"),
    contentGridWidth: getComputedStyle(innerOf(content)).getPropertyValue("width"),
    contentFlexBasis: getComputedStyle(content).getPropertyValue("flex-basis"),
    autoFlexGrow: getComputedStyle(numbered(autoNumber)).getPropertyValue("flex-grow"),
    tallWidth: tallBox.width,
    tallExpected: spanWidth(tall, 12, 24),
    tallTop: tallBox.top,
    tallBottom: tallBox.bottom,
    otherWidth: otherBox.width,
    otherTop: otherBox.top,
    otherBottom: otherBox.bottom,
    grownJustify: getComputedStyle(grownInner).getPropertyValue("justify-content"),
    grownRootOverflow: getComputedStyle(grownRoot).getPropertyValue("overflow"),
    wideWidth: wide.width,
    wideExpected: wide.expected,
    narrowWidth: narrow.width,
    narrowExpected: narrow.expected,
    pastMdWidth: pastMd.width,
    pastMdExpected: pastMd.expected,
    shortMdWidth: shortMd.width,
    shortMdExpected: shortMd.expected,
    afterWidth: after.width,
    afterExpected: after.expected,
    beforeWidth: before.width,
    beforeExpected: before.expected,
    streamedWidth: streamed.width,
    streamedExpected: streamed.expected,
    lastStreamedWidth: lastStreamed.width,
    lastStreamedExpected: lastStreamed.expected,
    afterRules: rulesAround(afterNumber),
    beforeRules: rulesAround(beforeNumber),
  };
}

function expectSpaceInspection(
  inspection: SpaceInspection,
  expected: Expected,
  fromMd: boolean,
): void {
  expect(inspection.above, "the minimum height follows h at each breakpoint").toBe(
    expected(fromMd ? "--osechi-spacing-xl" : "--osechi-spacing-md"),
  );
  expect(inspection.before, "the minimum width follows w, so a flex row cannot shrink it").toBe(
    expected("--osechi-spacing-lg"),
  );
  expect(inspection.pinned, "mih replaces h as the minimum height").toBe(
    expected("--osechi-spacing-xs"),
  );
  expect(inspection.blankMih, "a blank mih leaves h as the minimum height").toBe(
    expected("--osechi-spacing-xl"),
  );
  expect(
    inspection.mihFromMd,
    "h is the minimum height below the breakpoint mih names, and mih from it up",
  ).toBe(expected(fromMd ? "--osechi-spacing-xs" : "--osechi-spacing-xl"));
  expect(inspection.mihOverH, "mih from md holds over an h that changes at lg").toBe(
    expected(fromMd ? "--osechi-spacing-xs" : "--osechi-spacing-md"),
  );
  expect(
    inspection.miwFromMd,
    "w is the minimum width below the breakpoint miw names, and miw from it up",
  ).toBe(expected(fromMd ? "--osechi-spacing-xs" : "--osechi-spacing-lg"));
}

function expectCenterInspection(inspection: CenterInspection): void {
  expect(inspection.display).toBe("flex");
  expect(inspection.centred, "the content's margins to each edge are even").toBe(true);
  expect(inspection.linkDisplay).toBe("inline-flex");
  expect(inspection.href).toBe("#center");
}

function expectStackInspection(inspection: StackInspection, expected: Expected): void {
  expect(inspection.direction).toBe("column");
  expect(inspection.rowGap).toBe(expected("--osechi-spacing-md"));
  expect(inspection.align).toBe("stretch");
  expect(inspection.secondBelowFirst).toBe(true);
  expect(inspection.centredRowGap).toBe(expected("--osechi-spacing-xl"));
  expect(inspection.centredAlign).toBe("center");
}

function expectGroupInspection(inspection: GroupInspection, expected: Expected): void {
  expect(inspection.direction).toBe("row");
  expect(inspection.wrap).toBe("wrap");
  expect(inspection.columnGap).toBe(expected("--osechi-spacing-md"));
  expect(inspection.align).toBe("center");
  expect(inspection.grow).toBe("true");
  expect(
    Math.max(...inspection.widths) - Math.min(...inspection.widths),
    "each growing child takes the same share of the row",
  ).toBeLessThanOrEqual(1);
  expect(inspection.flexGrow).toBe("1");
  expect(inspection.wideMaxWidth).toBe("none");
  expect(inspection.wideWidth > inspection.shortWidth + 1).toBe(true);
}

function expectFlexInspection(
  inspection: FlexInspection,
  expected: Expected,
  fromMd: boolean,
): void {
  expect(inspection.display).toBe("flex");
  expect(inspection.direction).toBe(fromMd ? "row" : "column");
  expect(inspection.columnGap).toBe(
    expected(fromMd ? "--osechi-spacing-xl" : "--osechi-spacing-xs"),
  );
  expect(inspection.rowGap, "rowGap, a longhand, beats gap at md").toBe(
    expected("--osechi-spacing-sm"),
  );
  expect(inspection.align).toBe("center");
  expect(inspection.justify).toBe("space-between");
  expect(inspection.wrap).toBe("wrap");
  expect(inspection.listDisplay).toBe("flex");
  expect(inspection.listColumnGap).toBe(expected("--osechi-spacing-lg"));
}

function expectContainerInspection(inspection: ContainerInspection, expected: Expected): void {
  expect(inspection.plainMaxWidth).toBe(expected("--osechi-container-size-md"));
  expect(inspection.plainPaddingLeft).toBe(expected("--osechi-spacing-md"));
  expect(inspection.plainCentred).toBe(true);
  expect(inspection.plainStrategy).toBe("block");
  expect(inspection.xsMaxWidth).toBe(expected("--osechi-container-size-xs"));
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
  expect(inspection.backMaxWidth).toBe(expected("--osechi-container-size-xs"));
}

function expectSimpleGridInspection(
  inspection: SimpleGridInspection,
  expected: Expected,
  fromMd: boolean,
): void {
  expect(inspection.mediaDisplay).toBe("grid");
  expect(inspection.mediaColumns).toBe(fromMd ? 3 : 2);
  expect(inspection.mediaColumnGap).toBe(
    expected(fromMd ? "--osechi-spacing-lg" : "--osechi-spacing-xs"),
  );
  expect(inspection.mediaRowGap).toBe(expected("--osechi-spacing-xl"));
  expect(inspection.narrowColumns, "a 320 pixel container is past 18em").toBe(2);
  expect(inspection.wideColumns, "a 560 pixel container is past 30em").toBe(4);
  expect(inspection.nestedColumns, "a grid in one cell queries its own container").toBe(1);
  expect(
    inspection.pastMdColumns,
    `a 1024 pixel container is past the library's md, ${breakpointWidths.md}, whatever the viewport`,
  ).toBe(2);
  expect(
    inspection.largerTypeColumns,
    "a 1100 pixel container whose type is 20 pixels is past md, as a media query measures it",
  ).toBe(2);
  expect(
    inspection.shortMdColumns,
    `a 960 pixel container is short of the library's md, ${breakpointWidths.md}, whatever the viewport`,
  ).toBe(1);
  expect(inspection.narrowRowGap, "verticalSpacing follows spacing").toBe(
    expected("--osechi-spacing-md"),
  );
  expect(
    inspection.autoCellWidth >= 160 && inspection.filledColumns > 2,
    "auto-fill makes as many columns of at least 160 pixels as fit",
  ).toBe(true);
}

function expectGridInspection(
  inspection: GridInspection,
  expected: Expected,
  fromMd: boolean,
): void {
  const near = (actual: number, wanted: number) => Math.abs(actual - wanted) <= 1;

  expect(inspection.halfColumnGap).toBe(
    expected(fromMd ? "--osechi-spacing-lg" : "--osechi-spacing-xs"),
  );
  expect(
    near(inspection.halfWidth, inspection.halfExpected),
    "span 12 below md and 6 from md",
  ).toBe(true);
  expect(near(inspection.thirdWidth, inspection.thirdExpected)).toBe(true);
  expect(
    near(inspection.offsetDistance, inspection.offsetExpected),
    "an offset of 4 leaves four columns and their gaps empty",
  ).toBe(true);
  expect(
    inspection.orderedOneTop === inspection.orderedTwoTop &&
      (fromMd
        ? inspection.orderedOneLeft < inspection.orderedTwoLeft
        : inspection.orderedTwoLeft < inspection.orderedOneLeft),
    "order puts two first below md and one first from md, in one row",
  ).toBe(true);
  expect(inspection.contentWidth).not.toBe(inspection.contentGridWidth);
  expect(inspection.contentFlexBasis).toBe("auto");
  expect(inspection.autoFlexGrow).toBe("1");
  expect(
    near(inspection.tallWidth, inspection.otherWidth) &&
      near(inspection.tallWidth, inspection.tallExpected),
    "with grow, two columns of 6 out of 24 fill the row",
  ).toBe(true);
  expect(
    near(inspection.otherBottom, inspection.tallBottom) &&
      inspection.otherTop > inspection.tallTop + 1,
    "align flex-end puts the shorter column level with the bottom of the taller one",
  ).toBe(true);
  expect(inspection.grownJustify).toBe("center");
  expect(inspection.grownRootOverflow).toBe("hidden");
  expect(
    near(inspection.wideWidth, inspection.wideExpected),
    "a 480 pixel container is past md, 20em",
  ).toBe(true);
  expect(
    near(inspection.narrowWidth, inspection.narrowExpected),
    "a 240 pixel container is short of md",
  ).toBe(true);
  expect(
    near(inspection.pastMdWidth, inspection.pastMdExpected),
    `without breakpoints, a 1024 pixel container is past the library's md, ${breakpointWidths.md}, whatever the viewport`,
  ).toBe(true);
  expect(
    near(inspection.shortMdWidth, inspection.shortMdExpected),
    `without breakpoints, a 960 pixel container is short of the library's md, ${breakpointWidths.md}, whatever the viewport`,
  ).toBe(true);
  expect(
    near(inspection.afterWidth, inspection.afterExpected),
    "a column after a streamed Loading boundary keeps its container-query width",
  ).toBe(true);
  expect(
    near(inspection.beforeWidth, inspection.beforeExpected),
    "a column before a streamed Loading boundary keeps its container-query width",
  ).toBe(true);
  expect(
    near(inspection.streamedWidth, inspection.streamedExpected),
    "a column that streams in before a synchronous sibling keeps its container-query width after hydration",
  ).toBe(true);
  expect(
    near(inspection.lastStreamedWidth, inspection.lastStreamedExpected),
    "a column that streams in after a synchronous sibling, as the last column of its grid, keeps its container-query width after hydration",
  ).toBe(true);
  expect(
    inspection.afterRules,
    "once the page has hydrated, the streamed grid with a streamed column before a synchronous one holds its rules once, written by the grid and by no column",
  ).toEqual({ grid: 1, columns: 0 });
  expect(
    inspection.beforeRules,
    "once the page has hydrated, the streamed grid with a synchronous column before a streamed one holds its rules once, written by the grid and by no column",
  ).toEqual({ grid: 1, columns: 0 });
}

function spaceTargets(screen: Screen) {
  return [
    located(screen, { text: "Above the space" }),
    located(screen, { text: "Before the space" }),
    located(screen, { text: "Above the pinned space" }),
    located(screen, { text: "Above the space with a blank mih" }),
    located(screen, { text: "Above the space with mih from md" }),
    located(screen, { text: "Above the space with mih from md over h from lg" }),
    located(screen, { text: "Before the space with miw from md" }),
  ];
}

function centerTargets(screen: Screen) {
  return [
    located(screen, { text: "Centered content" }),
    located(screen, { role: "link", name: "Inline centered link" }),
  ];
}

function stackTargets(screen: Screen) {
  return [
    located(screen, { role: "button", name: "First in the stack" }),
    located(screen, { role: "button", name: "Second in the stack" }),
    located(screen, { text: "Top of the centred stack" }),
  ];
}

function groupTargets(screen: Screen) {
  return [
    located(screen, { role: "button", name: "First in the group" }),
    located(screen, { role: "button", name: "Grows" }),
    located(screen, { role: "button", name: "Grows too" }),
    located(screen, { role: "button", name: "Grows as well" }),
    located(screen, {
      role: "button",
      name: "A label wide enough to take more than its share of the row",
    }),
    located(screen, { role: "button", name: "Short" }),
  ];
}

function flexTargets(screen: Screen) {
  return [
    located(screen, { role: "button", name: "First in the flex" }),
    located(screen, { role: "list", name: "Flex list" }),
  ];
}

function containerTargets(screen: Screen) {
  return [
    located(screen, { text: "Inside the default container" }),
    located(screen, { text: "Inside the extra small container" }),
    located(screen, { text: "Inside the fluid container" }),
    located(screen, { text: "In the middle column of the grid container" }),
    located(screen, { text: "Breaks out of the grid container" }),
    located(screen, { text: "Back to the width of the grid container" }),
  ];
}

function simpleGridTargets(screen: Screen) {
  return [
    located(screen, { text: "First cell" }),
    located(screen, { text: "Cell of the narrow container" }),
    located(screen, { text: "Cell of the wide container" }),
    located(screen, { text: "Cell of the nested container" }),
    located(screen, { text: "Cell of a container past md" }),
    located(screen, { text: "Cell of a container past md in larger type" }),
    located(screen, { text: "Cell of a container short of md" }),
    located(screen, { text: "Auto-filled cell" }),
  ];
}

function gridTargets(screen: Screen) {
  return [
    located(screen, { text: "Half from md" }),
    located(screen, { text: "A third" }),
    located(screen, { text: "A third after an offset" }),
    located(screen, { text: "Ordered one" }),
    located(screen, { text: "Ordered two" }),
    located(screen, { text: "Content column" }),
    located(screen, { text: "Auto column" }),
    located(screen, { text: "Grows to half" }),
    located(screen, { text: "Grows to the other half" }),
    located(screen, { text: "Half of a wide container" }),
    located(screen, { text: "All of a narrow container" }),
    located(screen, { text: "Half of a container past md" }),
    located(screen, { text: "All of a container short of md" }),
    located(screen, { text: "After a streamed column" }),
    located(screen, { text: "Before a streamed column" }),
    located(screen, { text: "Streamed half" }),
    located(screen, { text: "Last streamed half" }),
  ];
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
        spaceTargets(screen),
        inspectSpacesNumbered,
      );

      expectSpaceInspection(inspection, expected, fromMd);
    });

    test(`${label} with scripts on, a Center puts its content in its middle, and an inline Center is an inline flex container that component makes a link`, async ({
      browser,
      hydrated,
      screen,
    }) => {
      await browser.setViewport({ width, height: viewportHeight });
      const inspection = await evaluateThroughTheNumbers(
        hydrated,
        centerTargets(screen),
        inspectCenterNumbered,
      );

      expectCenterInspection(inspection);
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
        stackTargets(screen),
        inspectStackNumbered,
      );

      expectStackInspection(inspection, expected);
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
        groupTargets(screen),
        inspectGroupNumbered,
      );

      expectGroupInspection(inspection, expected);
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
        flexTargets(screen),
        inspectFlexNumbered,
      );

      expectFlexInspection(inspection, expected, fromMd);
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
        containerTargets(screen),
        inspectContainerNumbered,
      );

      expectContainerInspection(inspection, expected);
      expect(inspection.backCentred).toBe(true);
    });

    test(`${label} with scripts on, a SimpleGrid takes the columns and spacing its breakpoints name, or with container queries the columns its container's width names, and fills a row with columns at least minColWidth wide`, async ({
      browser,
      expected,
      hydrated,
      screen,
    }) => {
      await browser.setViewport({ width, height: viewportHeight });
      const inspection = await evaluateThroughTheNumbers(
        hydrated,
        simpleGridTargets(screen),
        inspectSimpleGridNumbered,
      );

      expectSimpleGridInspection(inspection, expected, fromMd);
    });

    test(
      `${label} with scripts on, a Grid gives each column the share of its row that span names, at each breakpoint or container width, after an offset and in the order given, with auto and content spans, columns and grow`,
      { tags: ["rule:style-component-renders-carries"] },
      async ({ browser, expected, hydrated, screen }) => {
        await browser.setViewport({ width, height: viewportHeight });
        const inspection = await evaluateThroughTheNumbers(
          hydrated,
          gridTargets(screen),
          inspectGridNumbered,
          [String(fromMd ? 6 : 12), libraryStyleMark],
        );
        expectGridInspection(inspection, expected, fromMd);
      },
    );
  }
  test("past the lg breakpoint, a Space's mih or miw from md still holds over its h or w", async ({
    browser,
    expected,
    hydrated,
    screen,
  }) => {
    await browser.setViewport({ width: lgBreakpointInPixels + 100, height: viewportHeight });
    const inspection = await evaluateThroughTheNumbers(
      hydrated,
      spaceTargets(screen),
      inspectSpacesNumbered,
    );

    expect(inspection.blankMih, "a blank mih leaves h as the minimum height").toBe(
      expected("--osechi-spacing-xl"),
    );
    expect(
      inspection.mihFromMd,
      "h is the minimum height below the breakpoint mih names, and mih from it up",
    ).toBe(expected("--osechi-spacing-xs"));
    expect(inspection.mihOverH, "mih from md holds over an h that changes at lg").toBe(
      expected("--osechi-spacing-xs"),
    );
    expect(
      inspection.miwFromMd,
      "w is the minimum width below the breakpoint miw names, and miw from it up",
    ).toBe(expected("--osechi-spacing-xs"));
  });

  test("a page widened from one pixel below md to md passes the Box's checks and every layout check at md", async ({
    browser,
    expected,
    hydrated,
    screen,
    styleOf,
  }) => {
    await browser.setViewport({ width: mdBreakpointInPixels - 1, height: viewportHeight });
    await browser.setViewport({ width: mdBreakpointInPixels, height: viewportHeight });

    await expectTheBoxCascade({ expected, fromMd: true, screen, styleOf });

    const space = await evaluateThroughTheNumbers(
      hydrated,
      spaceTargets(screen),
      inspectSpacesNumbered,
    );
    expectSpaceInspection(space, expected, true);

    const center = await evaluateThroughTheNumbers(
      hydrated,
      centerTargets(screen),
      inspectCenterNumbered,
    );
    expectCenterInspection(center);

    const stack = await evaluateThroughTheNumbers(
      hydrated,
      stackTargets(screen),
      inspectStackNumbered,
    );
    expectStackInspection(stack, expected);

    const group = await evaluateThroughTheNumbers(
      hydrated,
      groupTargets(screen),
      inspectGroupNumbered,
    );
    expectGroupInspection(group, expected);

    const flex = await evaluateThroughTheNumbers(
      hydrated,
      flexTargets(screen),
      inspectFlexNumbered,
    );
    expectFlexInspection(flex, expected, true);

    const container = await evaluateThroughTheNumbers(
      hydrated,
      containerTargets(screen),
      inspectContainerNumbered,
    );
    expectContainerInspection(container, expected);

    const simpleGrid = await evaluateThroughTheNumbers(
      hydrated,
      simpleGridTargets(screen),
      inspectSimpleGridNumbered,
    );
    expectSimpleGridInspection(simpleGrid, expected, true);

    const grid = await evaluateThroughTheNumbers(
      hydrated,
      gridTargets(screen),
      inspectGridNumbered,
      ["6", libraryStyleMark],
    );
    expectGridInspection(grid, expected, true);
  });
});
