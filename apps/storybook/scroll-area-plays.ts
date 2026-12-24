import type { ScrollAreaProps } from "@osechi/core";
import type { within } from "storybook/test";
import { expect, fn, userEvent, waitFor } from "storybook/test";

type Playing = {
  readonly args: ScrollAreaProps;
  readonly canvas: ReturnType<typeof within>;
};

type ScrollAreaStory = {
  readonly args: Partial<ScrollAreaProps>;
  readonly play: (playing: Playing) => Promise<void>;
};

async function areaIn(canvas: Playing["canvas"]): Promise<HTMLElement> {
  const root = canvas.getByTestId("scroll-area");
  await waitFor(() => expect(viewportOf(root).tabIndex).toBe(0));
  return root;
}

function viewportOf(root: HTMLElement): HTMLElement {
  const viewport = root.querySelector<HTMLElement>(".osechi-ScrollArea-viewport");
  if (viewport === null) throw new Error("The area has no viewport.");
  return viewport;
}

function scrollbarOf(root: HTMLElement, orientation: "vertical" | "horizontal"): HTMLElement {
  const scrollbar = root.querySelector<HTMLElement>(
    `.osechi-ScrollArea-scrollbar[data-orientation="${orientation}"]`,
  );
  if (scrollbar === null) throw new Error(`The area has no ${orientation} scrollbar.`);
  return scrollbar;
}

const sizeOf = (element: HTMLElement) => [element.offsetWidth, element.offsetHeight];

export const hover = {
  args: { type: "hover", scrollHideDelay: 0 },
  play: async ({ canvas }) => {
    const root = await areaIn(canvas);
    const scrollbar = scrollbarOf(root, "vertical");
    await expect(scrollbar).not.toHaveAttribute("data-visible");
    await userEvent.hover(viewportOf(root));
    await waitFor(() => expect(scrollbar).toHaveAttribute("data-visible"));
    await userEvent.unhover(viewportOf(root));
    await waitFor(() => expect(scrollbar).not.toHaveAttribute("data-visible"));
  },
} satisfies ScrollAreaStory;

export const never = {
  args: { type: "never" },
  play: async ({ canvas }) => {
    await expect(scrollbarOf(await areaIn(canvas), "vertical")).not.toBeVisible();
  },
} satisfies ScrollAreaStory;

export const scrollbarSize = {
  args: { scrollbarSize: 6 },
  play: async ({ canvas }) => {
    const root = await areaIn(canvas);
    await expect(scrollbarOf(root, "vertical").offsetWidth).toBe(6);
    await expect(scrollbarOf(root, "horizontal").offsetHeight).toBe(6);
  },
} satisfies ScrollAreaStory;

export const oneAxis = {
  args: { scrollbars: "y" },
  play: async ({ canvas }) => {
    const root = await areaIn(canvas);
    await waitFor(() => expect(scrollbarOf(root, "vertical")).toBeVisible());
    await expect(root.querySelectorAll(".osechi-ScrollArea-scrollbar")).toHaveLength(1);
  },
} satisfies ScrollAreaStory;

export const offsetScrollbars = {
  args: { offsetScrollbars: "present" },
  play: async ({ canvas }) => {
    const viewport = viewportOf(await areaIn(canvas));
    await waitFor(() => expect(getComputedStyle(viewport).paddingBottom).toBe("12px"));
    await expect(getComputedStyle(viewport).paddingRight).toBe("12px");
  },
} satisfies ScrollAreaStory;

export const scrollFade = {
  args: { scrollFade: true, scrollFadeSize: 48 },
  play: async ({ canvas }) => {
    const viewport = viewportOf(await areaIn(canvas));
    await waitFor(() => expect(viewport).toHaveAttribute("data-fade-bottom"));
    await expect(viewport).not.toHaveAttribute("data-fade-top");
    await expect(getComputedStyle(viewport).maskImage).toContain("48px");
    viewport.scrollTo({ top: 40 });
    await waitFor(() => expect(viewport).toHaveAttribute("data-fade-top"));
    viewport.scrollTo({ top: 0 });
  },
} satisfies ScrollAreaStory;

export const tellsWhereItIs = {
  args: {
    onScrollPositionChange: fn(),
    onTopReached: fn(),
    onBottomReached: fn(),
    onLeftReached: fn(),
    onRightReached: fn(),
  },
  play: async ({ args, canvas }) => {
    const viewport = viewportOf(await areaIn(canvas));
    viewport.scrollTo({ top: 1000, left: 1000 });
    await waitFor(() => expect(args.onBottomReached).toHaveBeenCalledOnce());
    await expect(args.onRightReached).toHaveBeenCalledOnce();
    await expect(args.onScrollPositionChange).toHaveBeenLastCalledWith({
      x: viewport.scrollLeft,
      y: viewport.scrollTop,
    });
    viewport.scrollTo({ top: 0, left: 0 });
    await waitFor(() => expect(args.onTopReached).toHaveBeenCalledOnce());
    await expect(args.onLeftReached).toHaveBeenCalledOnce();
  },
} satisfies ScrollAreaStory;

export const startsAtAPosition = {
  args: { startScrollPosition: { x: 20, y: 80 } },
  play: async ({ canvas }) => {
    const viewport = viewportOf(await areaIn(canvas));
    await waitFor(() => expect([viewport.scrollLeft, viewport.scrollTop]).toEqual([20, 80]));
  },
} satisfies ScrollAreaStory;

export const scrollbarOnTheLeft = {
  args: { verticalScrollbarPosition: "left" },
  play: async ({ canvas }) => {
    const root = await areaIn(canvas);
    const { left } = scrollbarOf(root, "vertical").getBoundingClientRect();
    await expect(left).toBe(root.getBoundingClientRect().left);
  },
} satisfies ScrollAreaStory;

const viewportRef = fn();

export const namedViewport = {
  args: {
    overscrollBehavior: "contain",
    viewportProps: { role: "region", "aria-label": "Releases" },
    viewportRef,
  },
  play: async ({ canvas }) => {
    const region = canvas.getByRole("region", { name: "Releases" });
    await expect(getComputedStyle(region).overscrollBehaviorY).toBe("contain");
    await expect(viewportRef).toHaveBeenLastCalledWith(region);
    await waitFor(() => expect(region.tabIndex).toBe(0));
  },
} satisfies ScrollAreaStory;

export const rightToLeft = {
  args: { dir: "rtl" },
  play: async ({ canvas }) => {
    const root = await areaIn(canvas);
    const { left } = scrollbarOf(root, "vertical").getBoundingClientRect();
    await expect(left).toBe(root.getBoundingClientRect().left);
    await expect(sizeOf(root)).toEqual([240, 160]);
  },
} satisfies ScrollAreaStory;

export const overflowingAlike = [
  {
    values: ["auto", "always"],
    because: {
      kind: "design",
      reason: "the content overflows both axes, so auto shows its scrollbars as always does",
    },
  },
] as const;

export async function scrollbarsSettled(canvasElement: Element): Promise<void> {
  const viewports = [...canvasElement.querySelectorAll<HTMLElement>(".osechi-ScrollArea-viewport")];
  await waitFor(() => expect(viewports.filter(({ tabIndex }) => tabIndex !== 0)).toEqual([]));
  await Promise.all(canvasElement.getAnimations({ subtree: true }).map((each) => each.finished));
}
