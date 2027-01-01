import { Group, Pagination, type PaginationRootProps } from "@osechi/core";
import { createPagination } from "@osechi/primitives";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn } from "storybook/test";
import { configuratorOf } from "#/configurator-story.tsx";
import { everyValueOf } from "#/every-value.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const meta = {
  component: Pagination.Root,
  argTypes: argTypesOf(Pagination.Root),
  args: { total: 10, "aria-label": "Results", onChange: fn() },
  render: (args: PaginationRootProps) => (
    <Pagination.Root {...args}>
      <Group gap={4}>
        <Pagination.First />
        <Pagination.Previous />
        <Pagination.Items />
        <Pagination.Label />
        <Pagination.Next />
        <Pagination.Last />
      </Group>
    </Pagination.Root>
  ),
} satisfies ComponentMeta<typeof Pagination.Root>;

export default meta;

type Story = ComponentStory<typeof meta>;

type Canvas = Parameters<NonNullable<Story["play"]>>[0]["canvas"];

const page = (canvas: Canvas, name: string) => canvas.getByRole("button", { name });

const lookOf = (element: Element) => getComputedStyle(element);

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  args: { disabled: false },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Last page" }));
    await expect(canvas.getByRole("button", { name: "10" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    await expect(canvas.getByRole("button", { name: "Next page" })).toBeDisabled();
  },
};

export const Narrow: Story = {
  args: { layout: "responsive", w: 320 },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Page 1 of 10")).toBeVisible();
    await expect(canvas.queryByRole("button", { name: "2" })).toBeNull();
  },
};

export const EdgeCallbacks: Story = {
  args: {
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

export const RangeAndLook: Story = {
  args: {
    startValue: 5,
    total: 24,
    defaultValue: 14,
    siblings: 2,
    boundaries: 2,
    size: "lg",
    radius: 6,
    color: "rgb(0, 100, 0)",
    autoContrast: false,
  },
  play: async ({ canvas }) => {
    await expect(
      ["5", "6", "12", "13", "14", "15", "16", "23", "24"].map(
        (name) => page(canvas, name).offsetHeight,
      ),
    ).toEqual(Array.from({ length: 9 }, () => 38));
    await expect(canvas.queryByRole("button", { name: "11" })).toBeNull();
    const { backgroundColor, borderTopLeftRadius, color } = lookOf(page(canvas, "14"));
    await expect([backgroundColor, borderTopLeftRadius, color]).toEqual([
      "rgb(0, 100, 0)",
      "6px",
      "rgb(255, 255, 255)",
    ]);
  },
};

export const Links: Story = {
  args: { getItemProps: (number) => ({ component: "a", href: `#page-${number}` }) },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("link", { name: "2" })).toHaveAttribute("href", "#page-2");
  },
};

export const Controller: Story = {
  render: (args: PaginationRootProps) => {
    const pages = createPagination({ total: 20, initialPage: 7 });
    return (
      <Pagination.Root {...args} controller={pages}>
        <Pagination.Items />
      </Pagination.Root>
    );
  },
  play: async ({ canvas }) => {
    await expect(page(canvas, "7")).toHaveAttribute("aria-current", "page");
  },
};

const everyDisabled = everyValueOf(meta, "disabled");
export const EveryDisabled: Story = { ...everyDisabled, play: everyDisabled.play };

const everyLayout = everyValueOf(meta, "layout", { args: { w: 320 } });
export const EveryLayout: Story = { ...everyLayout, play: everyLayout.play };
