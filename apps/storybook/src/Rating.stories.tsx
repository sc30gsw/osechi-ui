import { Rating } from "@osechi/core";
import { expect, fireEvent, fn, userEvent, waitFor, type within } from "storybook/test";
import { argTypesOf } from "virtual:story-controls";
import { configuratorOf } from "#/configurator-story.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

type Canvas = ReturnType<typeof within>;

const radio = (canvas: Canvas, name: string) => canvas.getByRole("radio", { name });
const partsIn = (root: HTMLElement, part: keyof typeof Rating.classes) => [
  ...root.querySelectorAll<HTMLElement>(`.${Rating.classes[part]}`),
];
const filledIn = (root: HTMLElement) =>
  partsIn(root, "starSymbol").filter((star) => star.hasAttribute("data-filled")).length;
const starWidth = (root: HTMLElement) =>
  getComputedStyle(partsIn(root, "starSymbol")[0] as HTMLElement).width;

const meta = {
  component: Rating,
  argTypes: argTypesOf(Rating),
  args: { "aria-label": "Tea", defaultValue: 3 },
} satisfies ComponentMeta<typeof Rating>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {};

export const Rated: Story = {
  args: { onChange: fn(), disabled: false, readOnly: false, name: "tea" },
  play: async ({ args, canvas, canvasElement }) => {
    await expect(radio(canvas, "3")).toBeChecked();
    await expect(radio(canvas, "3")).toHaveAttribute("name", "tea");
    await userEvent.click(radio(canvas, "4"));
    await expect(args.onChange).toHaveBeenCalledExactlyOnceWith(4);
    await waitFor(() => expect(radio(canvas, "4")).toBeChecked());
    await expect(filledIn(canvasElement)).toBe(4);
  },
};

export const HeldByTheApp: Story = {
  args: { value: 2 },
  play: async ({ canvas, canvasElement }) => {
    await userEvent.click(radio(canvas, "5"));
    await userEvent.unhover(radio(canvas, "5"));
    await waitFor(() => expect(radio(canvas, "2")).toBeChecked());
    await expect(filledIn(canvasElement)).toBe(2);
  },
};

export const Hovered: Story = {
  args: { onHover: fn() },
  play: async ({ args, canvas, canvasElement }) => {
    await userEvent.hover(radio(canvas, "5"));
    await expect(args.onHover).toHaveBeenLastCalledWith(5);
    await waitFor(() => expect(filledIn(canvasElement)).toBe(5));
  },
};

export const Halves: Story = {
  args: { fractions: 2, defaultValue: 2.5 },
  play: async ({ canvas, canvasElement }) => {
    await expect(radio(canvas, "2.5")).toBeChecked();
    await userEvent.click(radio(canvas, "3.5"));
    await waitFor(() => expect(radio(canvas, "3.5")).toBeChecked());
    await expect(filledIn(canvasElement)).toBe(4);
  },
};

export const Clearable: Story = {
  args: { allowClear: true, onChange: fn() },
  play: async ({ args, canvas, canvasElement }) => {
    await userEvent.click(radio(canvas, "3"));
    await expect(args.onChange).toHaveBeenLastCalledWith(0);
    await waitFor(() => expect(filledIn(canvasElement)).toBe(0));
  },
};

export const NotClearable: Story = {
  args: { allowClear: false, onChange: fn() },
  play: async ({ args, canvas }) => {
    await userEvent.click(radio(canvas, "3"));
    await expect(args.onChange).toHaveBeenLastCalledWith(3);
  },
};

export const SelectedOnly: Story = {
  args: { highlightSelectedOnly: true },
  play: async ({ canvasElement }) => {
    await expect(filledIn(canvasElement)).toBe(1);
  },
};

export const EveryStarUpToIt: Story = {
  args: { highlightSelectedOnly: false },
  play: async ({ canvasElement }) => {
    await expect(filledIn(canvasElement)).toBe(3);
  },
};

export const TenStars: Story = {
  args: { count: 10, defaultValue: 7 },
  play: async ({ canvas }) => {
    await expect(radio(canvas, "10")).toBeInTheDocument();
  },
};

export const SymbolsOfItsOwn: Story = {
  args: { emptySymbol: "🤍", fullSymbol: (value: number) => (value < 3 ? "💛" : "❤️") },
  play: async ({ canvasElement }) => {
    await expect(canvasElement).toHaveTextContent("💛💛❤️🤍🤍");
  },
};

export const NamedStars: Story = {
  args: { getSymbolLabel: (value: number) => `${value} of 5` },
  play: async ({ canvas }) => {
    await expect(radio(canvas, "3 of 5")).toBeChecked();
  },
};

export const Coloured: Story = {
  args: { color: "red" },
  play: async ({ canvasElement }) => {
    const [star] = partsIn(canvasElement, "starSymbol");
    await expect(getComputedStyle(star as HTMLElement).fill).not.toBe(
      getComputedStyle(partsIn(canvasElement, "starSymbol")[4] as HTMLElement).fill,
    );
  },
};

const starsOf =
  (width: string): Story["play"] =>
  async ({ canvasElement }) => {
    await expect(starWidth(canvasElement)).toBe(width);
  };

export const ExtraSmall: Story = { args: { size: "xs" }, play: starsOf("14px") };

export const Small: Story = { args: { size: "sm" }, play: starsOf("18px") };

export const Medium: Story = { args: { size: "md" }, play: starsOf("20px") };

export const Large: Story = { args: { size: "lg" }, play: starsOf("28px") };

export const ExtraLarge: Story = { args: { size: "xl" }, play: starsOf("32px") };

export const ReadOnly: Story = {
  args: { readOnly: true, "aria-label": undefined, defaultValue: 3.7, fractions: 10 },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("img", { name: "3.7" })).toBeVisible();
    await expect(canvas.queryAllByRole("radio")).toHaveLength(0);
  },
};

export const Disabled: Story = {
  args: { disabled: true, onChange: fn() },
  play: async ({ args, canvas }) => {
    await expect(radio(canvas, "3")).toBeDisabled();
    await fireEvent.click(radio(canvas, "4"));
    await expect(args.onChange).not.toHaveBeenCalled();
  },
};

export const ByKeyboard: Story = {
  args: { onChange: fn() },
  play: async ({ args, canvas, canvasElement }) => {
    await userEvent.tab();
    await expect(radio(canvas, "3")).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    await expect(args.onChange).toHaveBeenLastCalledWith(3);
    await expect(filledIn(canvasElement)).toBe(3);
  },
};
