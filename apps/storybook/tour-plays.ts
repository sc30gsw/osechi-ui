import type { TourPosition } from "@osechi/core";
import { expect, type Mock, userEvent, waitFor, within } from "storybook/test";
import { calledIn, drawnIn, drawnUntil } from "#/popover-plays.ts";

type Canvas = ReturnType<typeof within>;

type Context<Args = object> = { readonly canvas: Canvas; readonly args: Args };

export const opener = "Start the tour";

export const onPage = () => within(document.body);

export const partOf = (name: string) =>
  document.querySelector<HTMLElement>(
    ["Tour", "TourRoot"].map((tour) => `[class~="osechi-${tour}-${name}"]`).join(),
  );

export function drawnPart(name: string): HTMLElement {
  const part = partOf(name);
  if (part === null) throw new Error(`the tour draws no ${name}`);
  return part;
}

export async function shownPart(name: string): Promise<HTMLElement> {
  await drawnUntil(() => partOf(name) !== null, `the tour draws no ${name}`);
  const part = drawnPart(name);
  await drawnIn(part);
  return part;
}

const settling = { timeout: 3000 };

export async function shownTooltip(): Promise<HTMLElement> {
  const tooltip = await onPage().findByRole("dialog", undefined, settling);
  await drawnIn(tooltip);
  return tooltip;
}

export async function started(canvas: Canvas): Promise<HTMLElement> {
  await userEvent.click(canvas.getByRole("button", { name: opener }));
  return shownTooltip();
}

export const press = (name: string) =>
  userEvent.click(
    [
      ...document.querySelectorAll<HTMLElement>(
        '[class*="osechi-Tour"][class*="navigationButton"]',
      ),
    ].find(({ textContent }) => textContent === name) ?? drawnPart(`button named ${name}`),
  );

export const isOnStep = (step: number, of = 3) =>
  waitFor(() => expect(drawnPart("stepCounter")).toHaveTextContent(`${step} of ${of}`), settling);

export const isOver = () => waitFor(() => expect(partOf("tooltip")).toBeNull(), settling);

const aWhile = () => new Promise((resolve) => setTimeout(resolve, 300));

async function staysOn(): Promise<void> {
  await aWhile();
  await expect(drawnPart("tooltip")).toBeVisible();
}

function onTopOf(element: HTMLElement): Element | null {
  const { left, top, width, height } = element.getBoundingClientRect();
  return document.elementFromPoint(left + width / 2, top + height / 2);
}

const target = (canvas: Canvas) => canvas.getByRole("button", { name: "Save" });

type Told = Readonly<
  Partial<Record<"onClose" | "onStepChange" | "onStepOpen" | "onStepClose", unknown>>
>;

const calls = (spy: unknown) => (spy as Mock).mock.calls;

const styleOf = (part: string) => getComputedStyle(drawnPart(part));

const away = 12;

const middleOf = (from: number, to: number) => (from + to) / 2;

function alignedAs(
  align: string | undefined,
  [from, to]: readonly [number, number],
  [targetFrom, targetTo]: readonly [number, number],
): number {
  if (align === "start") return from - targetFrom;
  if (align === "end") return to - targetTo;
  return middleOf(from, to) - middleOf(targetFrom, targetTo);
}

function missBy(position: TourPosition, tooltip: DOMRect, about: DOMRect): readonly number[] {
  const [side, align] = position.split("-");
  const across = alignedAs(align, [tooltip.left, tooltip.right], [about.left, about.right]);
  const down = alignedAs(align, [tooltip.top, tooltip.bottom], [about.top, about.bottom]);
  if (side === "top") return [about.top - tooltip.bottom - away, across];
  if (side === "bottom") return [tooltip.top - about.bottom - away, across];
  if (side === "left") return [about.left - tooltip.right - away, down];
  if (side === "right") return [tooltip.left - about.right - away, down];
  return [across, down];
}

export const isPlacedAt =
  (position: TourPosition) =>
  async ({ canvas }: Context) => {
    const tooltip = await started(canvas);
    await waitFor(() => {
      const missed = missBy(
        position,
        tooltip.getBoundingClientRect(),
        target(canvas).getBoundingClientRect(),
      );
      return expect(missed.map(Math.abs).filter((miss) => miss > 1)).toEqual([]);
    }, settling);
  };

export const inTheMiddle = {
  display: "flex",
  "flex-direction": "column",
  "align-items": "center",
  "justify-content": "center",
  gap: "1rem",
  height: "100vh",
} as const;

export const narrow = 130;

export const tourPlays = {
  tellsEachStep: async ({ args, canvas }: Context<Told>) => {
    await started(canvas);
    await press("Next");
    await isOnStep(2);
    await press("Back");
    await isOnStep(1);
    await press("Next");
    await press("Next");
    await isOnStep(3);
    await press("Close");
    await isOver();
    await expect(calls(args.onStepChange)).toEqual([[1], [0], [1], [2], [0]]);
    await expect(calls(args.onStepOpen)).toEqual([[0], [1], [0], [1], [2]]);
    await expect(calls(args.onStepClose)).toEqual([[0], [1], [0], [1], [2]]);
    await expect(args.onClose).toHaveBeenCalledTimes(1);
    await started(canvas);
  },
  movedByTheArrowKeys: async ({ canvas }: Context) => {
    await started(canvas);
    await userEvent.keyboard("{ArrowRight}");
    await isOnStep(2);
    await userEvent.keyboard("{ArrowLeft}");
    await isOnStep(1);
  },
  notMovedByTheArrowKeys: async ({ canvas }: Context) => {
    await started(canvas);
    await userEvent.keyboard("{ArrowRight}");
    await staysOn();
    await isOnStep(1);
  },
  endedByEscape: async ({ canvas }: Context) => {
    await started(canvas);
    await userEvent.keyboard("{Escape}");
    await isOver();
    await started(canvas);
  },
  notEndedByEscape: async ({ canvas }: Context) => {
    await started(canvas);
    await userEvent.keyboard("{Escape}");
    await staysOn();
  },
  endedByAPressOnTheOverlay: async ({ canvas }: Context) => {
    await started(canvas);
    await userEvent.click(drawnPart("overlay"));
    await isOver();
    await started(canvas);
  },
  notEndedByAPressOnTheOverlay: async ({ canvas }: Context) => {
    await started(canvas);
    await userEvent.click(drawnPart("overlay"));
    await staysOn();
  },
  coversThePage: async ({ canvas }: Context) => {
    await started(canvas);
    await shownPart("overlay");
  },
  leavesThePageUncovered: async ({ canvas }: Context) => {
    await started(canvas);
    await expect(partOf("overlay")).toBeNull();
  },
  letsThePressThrough: async ({ canvas }: Context) => {
    await started(canvas);
    await waitFor(() =>
      expect(target(canvas)).toContainElement(onTopOf(target(canvas)) as HTMLElement),
    );
  },
  takesThePress: async ({ canvas }: Context) => {
    await started(canvas);
    await shownPart("overlay");
    await expect(drawnPart("overlay")).toContainElement(onTopOf(target(canvas)) as SVGElement);
  },
  endedByItsCloseButton: async ({ canvas }: Context) => {
    const tooltip = await started(canvas);
    await userEvent.click(within(tooltip).getByRole("button", { name: "Close" }));
    await isOver();
    await started(canvas);
  },
  hasNoCloseButton: async ({ canvas }: Context) => {
    const tooltip = await started(canvas);
    await expect(within(tooltip).queryByRole("button", { name: "Close" })).toBeNull();
  },
  isOnTheSecondStep: async ({ canvas }: Context) => {
    await started(canvas);
    await isOnStep(2);
  },
  staysOnTheStepOfTheApp: async ({ canvas }: Context) => {
    await started(canvas);
    await isOnStep(2);
    await press("Back");
    await staysOn();
    await isOnStep(2);
  },
  isInAPortal: async ({ canvas }: Context) => {
    const tooltip = await started(canvas);
    await expect(canvas.queryByRole("dialog")).toBeNull();
    await expect(tooltip).toBeVisible();
  },
  isInItsPlace: async ({ canvas }: Context) => {
    await started(canvas);
    await expect(canvas.getByRole("dialog")).toBeVisible();
  },
  isInThePortalGiven: async ({ canvas }: Context) => {
    const tooltip = await started(canvas);
    await expect(document.querySelector("#tour-portal")).toContainElement(tooltip);
  },
  saysTheTextsGiven: async ({ canvas }: Context) => {
    const tooltip = await started(canvas);
    await expect(within(tooltip).getByRole("button", { name: "Not now" })).toBeVisible();
    await expect(within(tooltip).getByText("Step 1 / 3")).toBeVisible();
  },
  takesTheColour: async ({ canvas }: Context) => {
    const tooltip = await started(canvas);
    const next = within(tooltip).getByRole("button", { name: "Next" });
    await expect(getComputedStyle(next).backgroundColor).toBe("rgb(120, 40, 160)");
  },
  takesTheOverlayColour: async ({ canvas }: Context) => {
    await started(canvas);
    const layer = drawnPart("overlay").querySelector(":scope > rect");
    await expect(layer && getComputedStyle(layer).fill).toBe("rgba(20, 60, 120, 0.7)");
  },
  takesTheShadow: async ({ canvas }: Context) => {
    await started(canvas);
    await expect(styleOf("tooltip").boxShadow).toContain("12px");
  },
  takesTheZIndex: async ({ canvas }: Context) => {
    await started(canvas);
    await expect(styleOf("root").zIndex).toBe("50");
  },
  hasAWideSquareHole: async ({ canvas }: Context) => {
    await started(canvas);
    await waitFor(() => expect(partOf("spotlight")).not.toBeNull());
    const { left, width } = target(canvas).getBoundingClientRect();
    const hole = drawnPart("spotlight");
    await waitFor(() => expect(Number(hole.getAttribute("x"))).toBeCloseTo(left - 24, 0));
    await expect(Number(hole.getAttribute("width"))).toBeCloseTo(width + 48, 0);
    await expect(hole).toHaveAttribute("rx", "0");
  },
  tellsItsTransition: async ({
    args,
    canvas,
  }: Context<{ readonly transitionProps?: { onEntered?: unknown; onExited?: unknown } }>) => {
    await started(canvas);
    await calledIn(args.transitionProps?.onEntered);
    await userEvent.keyboard("{Escape}");
    await isOver();
    await expect(args.transitionProps?.onExited).toHaveBeenCalledTimes(1);
  },
} as const;
