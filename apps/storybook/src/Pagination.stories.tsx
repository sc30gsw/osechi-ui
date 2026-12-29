import { Button, Pagination, type PaginationProps } from "@osechi/core";
import { createPagination } from "@osechi/primitives";
import { createSignal } from "solid-js";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn } from "storybook/test";
import { configuratorOf } from "#/configurator-story.tsx";
import { everyValueOf } from "#/every-value.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const meta = {
  component: Pagination,
  argTypes: argTypesOf(Pagination),
  args: { total: 10, "aria-label": "Results", onChange: fn() },
} satisfies ComponentMeta<typeof Pagination>;

export default meta;

type Story = ComponentStory<typeof meta>;

type Canvas = Parameters<NonNullable<Story["play"]>>[0]["canvas"];

const page = (canvas: Canvas, name: string) => canvas.getByRole("button", { name });

const pagesIn = (canvas: Canvas) =>
  canvas
    .getAllByRole("button")
    .filter((control) => !control.hasAttribute("aria-label"))
    .map(({ textContent }) => textContent);

const lookOf = (element: Element) => getComputedStyle(element);

const still = { style: { "--osechi-duration-fast": "0s" } } as const;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  args: { disabled: false, withControls: true, withEdges: false, withPages: true },
  play: async ({ args, canvas, userEvent }) => {
    await expect(page(canvas, "Previous page")).toBeDisabled();
    await expect(canvas.queryByRole("button", { name: "First page" })).toBeNull();
    await userEvent.click(page(canvas, "2"));
    await expect(page(canvas, "2")).toHaveAttribute("aria-current", "page");
    await expect(args.onChange).toHaveBeenCalledWith(2);
    await expect(page(canvas, "Previous page")).toBeEnabled();
  },
};

export const FocusGoesToTheLastPage: Story = {
  args: { total: 2 },
  play: async ({ canvas, userEvent }) => {
    page(canvas, "Next page").focus();
    await userEvent.keyboard("{Enter}");
    await expect(page(canvas, "2")).toHaveFocus();
  },
};

export const WithEdges: Story = {
  args: { withEdges: true, defaultValue: 5 },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(page(canvas, "Last page"));
    await expect(page(canvas, "10")).toHaveAttribute("aria-current", "page");
    await userEvent.click(page(canvas, "First page"));
    await expect(page(canvas, "1")).toHaveAttribute("aria-current", "page");
  },
};

export const PagesOnly: Story = {
  args: { withControls: false },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("button", { name: "Next page" })).toBeNull();
  },
};

export const ControlsOnly: Story = {
  args: { withPages: false },
  play: async ({ canvas }) => {
    await expect(pagesIn(canvas)).toEqual([]);
  },
};

export const SiblingsAndBoundaries: Story = {
  args: { total: 20, defaultValue: 10, siblings: 2, boundaries: 2 },
  play: async ({ canvas }) => {
    await expect(pagesIn(canvas)).toEqual("1 2 8 9 10 11 12 19 20".split(" "));
  },
};

export const StartValue: Story = {
  args: { startValue: 5, total: 9 },
  play: async ({ canvas }) => {
    await expect(pagesIn(canvas)).toEqual(["5", "6", "7", "8", "9"]);
    await expect(page(canvas, "Previous page")).toBeDisabled();
  },
};

export const Sizes: Story = {
  render: () => (
    <div style={{ display: "grid", gap: "1rem" }}>
      <Pagination total={3} size="xs" aria-label="Extra small" />
      <Pagination total={3} size="sm" aria-label="Small" />
      <Pagination total={3} size="md" aria-label="Medium" />
      <Pagination total={3} size="lg" aria-label="Large" />
      <Pagination total={3} size="xl" aria-label="Extra large" />
      <Pagination total={3} size={60} aria-label="Sixty" />
    </div>
  ),
  play: async ({ canvas }) => {
    await expect(
      canvas.getAllByRole("button", { name: "2" }).map((each) => {
        const { width, height } = each.getBoundingClientRect();
        return [width, height];
      }),
    ).toEqual([22, 26, 32, 38, 44, 60].map((side) => [side, side]));
  },
};

export const RadiusAndGap: Story = {
  args: { radius: 6, gap: 20 },
  play: async ({ canvas }) => {
    await expect(lookOf(page(canvas, "1")).borderTopLeftRadius).toBe("6px");
    const [one, two] = ["1", "2"].map((name) => page(canvas, name).getBoundingClientRect());
    await expect(two.left - one.right).toBeCloseTo(20, 1);
  },
};

export const Color: Story = {
  args: { ...still, color: "rgb(0, 100, 0)" },
  play: async ({ canvas }) => {
    await expect(lookOf(page(canvas, "1")).backgroundColor).toBe("rgb(0, 100, 0)");
    await expect(lookOf(page(canvas, "2")).backgroundColor).toBe("rgba(0, 0, 0, 0)");
  },
};

export const WhiteText: Story = {
  args: { color: "rgb(0, 100, 0)", autoContrast: false },
  play: async ({ canvas }) => {
    await expect(lookOf(page(canvas, "1")).color).toBe("rgb(255, 255, 255)");
  },
};

export const Icons: Story = {
  args: {
    withEdges: true,
    defaultValue: 5,
    firstIcon: "«",
    previousIcon: "‹",
    nextIcon: "›",
    lastIcon: "»",
    dotsIcon: "…",
  },
  play: async ({ canvas }) => {
    await expect(
      ["First page", "Previous page", "Next page", "Last page"].map(
        (name) => page(canvas, name).textContent,
      ),
    ).toEqual(["«", "‹", "›", "»"]);
    await expect(canvas.getAllByText("…")).toHaveLength(2);
  },
};

export const RightToLeft: Story = {
  args: { dir: "rtl", defaultValue: 5 },
  play: async ({ canvas }) => {
    const next = page(canvas, "Next page");
    await expect(next.getBoundingClientRect().left).toBeLessThan(
      page(canvas, "Previous page").getBoundingClientRect().left,
    );
    await expect(next.firstElementChild && lookOf(next.firstElementChild).transform).toBe(
      "matrix(-1, 0, 0, 1, 0, 0)",
    );
  },
};

export const Narrow: Story = {
  args: {
    layout: "responsive",
    w: 320,
    formatLabel: ({ page: current, totalPages }) => `${current} / ${totalPages}`,
  },
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getByText("1 / 10")).toBeVisible();
    await expect(pagesIn(canvas)).toEqual([]);
    await userEvent.click(page(canvas, "Next page"));
    await expect(canvas.getByText("2 / 10")).toBeVisible();
  },
};

export const EdgeCallbacks: Story = {
  args: {
    withEdges: true,
    defaultValue: 5,
    onFirstPage: fn(),
    onPreviousPage: fn(),
    onNextPage: fn(),
    onLastPage: fn(),
  },
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(page(canvas, "Next page"));
    await expect(args.onNextPage).toHaveBeenCalledOnce();
    await userEvent.click(page(canvas, "Previous page"));
    await expect(args.onPreviousPage).toHaveBeenCalledOnce();
    await userEvent.click(page(canvas, "Last page"));
    await expect(args.onLastPage).toHaveBeenCalledOnce();
    await userEvent.click(page(canvas, "First page"));
    await expect(args.onFirstPage).toHaveBeenCalledOnce();
  },
};

export const HeldPage: Story = {
  args: { value: 3 },
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(page(canvas, "4"));
    await expect(args.onChange).toHaveBeenCalledWith(4);
    await expect(page(canvas, "3")).toHaveAttribute("aria-current", "page");
  },
};

export const Disabled: Story = {
  args: { disabled: true },
  play: async ({ canvas }) => {
    await expect(page(canvas, "2")).toBeDisabled();
  },
};

export const ContrastingText: Story = {
  args: { color: "rgb(255, 255, 0)", autoContrast: true },
  play: async ({ canvas }) => {
    await expect(lookOf(page(canvas, "1")).color).not.toBe("rgb(255, 255, 255)");
  },
};

export const Wide: Story = {
  args: { layout: "default", w: 320 },
  play: async ({ canvas }) => {
    await expect(page(canvas, "2")).toBeVisible();
  },
};

export const Links: Story = {
  args: {
    getItemProps: (number) => ({ component: "a", href: `#page-${number}` }),
    getControlProps: (control) => ({ component: "a", href: `#${control}` }),
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("link", { name: "2" })).toHaveAttribute("href", "#page-2");
    await expect(canvas.getByRole("link", { name: "Previous page" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
  },
};

export const HiddenWhileOnePage: Story = {
  args: { hideWithOnePage: true },
  render: (args: PaginationProps) => {
    const [total, setTotal] = createSignal(1);
    return (
      <>
        <Button onClick={() => setTotal(3)}>Load more</Button>
        <Pagination {...args} total={total()} />
      </>
    );
  },
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.queryByRole("navigation")).toBeNull();
    await userEvent.click(page(canvas, "Load more"));
    await expect(await canvas.findByRole("navigation")).toBeVisible();
  },
};

export const OnePageShown: Story = {
  args: { total: 1, hideWithOnePage: false },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("navigation")).toBeVisible();
  },
};

export const Controller: Story = {
  render: (args: PaginationProps) => {
    const pages = createPagination({ total: 20, initialPage: 7 });
    return (
      <>
        <p>You read page {pages.active()}.</p>
        <Pagination {...args} controller={pages} />
      </>
    );
  },
  play: async ({ canvas, userEvent }) => {
    await expect(page(canvas, "7")).toHaveAttribute("aria-current", "page");
    await userEvent.click(page(canvas, "8"));
    await expect(canvas.getByText("You read page 8.")).toBeVisible();
  },
};

const everyDisabled = everyValueOf(meta, "disabled");
export const EveryDisabled: Story = { ...everyDisabled, play: everyDisabled.play };

const everyLayout = everyValueOf(meta, "layout", { args: { w: 320 } });
export const EveryLayout: Story = { ...everyLayout, play: everyLayout.play };

const everyEdges = everyValueOf(meta, "withEdges");
export const EveryWithEdges: Story = { ...everyEdges, play: everyEdges.play };

const everyControls = everyValueOf(meta, "withControls");
export const EveryWithControls: Story = { ...everyControls, play: everyControls.play };

const everyPages = everyValueOf(meta, "withPages");
export const EveryWithPages: Story = { ...everyPages, play: everyPages.play };

const everyContrast = everyValueOf(meta, "autoContrast", { args: { color: "rgb(255, 255, 0)" } });
export const EveryAutoContrast: Story = { ...everyContrast, play: everyContrast.play };

const everyHide = everyValueOf(meta, "hideWithOnePage", { args: { total: 1 } });
export const EveryHideWithOnePage: Story = { ...everyHide, play: everyHide.play };
