import { SegmentedControl } from "@osechi/core";
import { expect, fn, userEvent, waitFor, type within } from "storybook/test";
import { argTypesOf } from "virtual:story-controls";
import { configuratorOf } from "#/configurator-story.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

type Canvas = ReturnType<typeof within>;

const views = ["Day", "Week", "Month"];
const weekOff = ["Day", { value: "Week", label: "Week", disabled: true }, "Month"];

const radio = (canvas: Canvas, name: string) => canvas.getByRole("radio", { name });
const partsIn = (root: HTMLElement, part: keyof typeof SegmentedControl.classes) => [
  ...root.querySelectorAll<HTMLElement>(`.${SegmentedControl.classes[part]}`),
];
const firstIn = (root: HTMLElement, part: keyof typeof SegmentedControl.classes) =>
  partsIn(root, part)[0] as HTMLElement;
const linesIn = (root: HTMLElement) =>
  partsIn(root, "control").filter((control) => control.hasAttribute("data-separated")).length;

const meta = {
  component: SegmentedControl,
  argTypes: argTypesOf(SegmentedControl),
  args: { "aria-label": "View", data: views },
} satisfies ComponentMeta<typeof SegmentedControl>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {};

export const Chosen: Story = {
  args: { defaultValue: "Week", name: "view", onChange: fn(), disabled: false, readOnly: false },
  play: async ({ args, canvas }) => {
    await expect(radio(canvas, "Week")).toBeChecked();
    await expect(radio(canvas, "Week")).toHaveAttribute("name", "view");
    await userEvent.click(radio(canvas, "Month"));
    await expect(args.onChange).toHaveBeenCalledExactlyOnceWith("Month");
    await waitFor(() => expect(radio(canvas, "Month")).toBeChecked());
  },
};

export const HeldByTheApp: Story = {
  args: { value: "Day" },
  play: async ({ canvas }) => {
    await userEvent.click(radio(canvas, "Month"));
    await waitFor(() => expect(radio(canvas, "Day")).toBeChecked());
  },
};

export const ByKeyboard: Story = {
  args: { onChange: fn() },
  play: async ({ args, canvas }) => {
    await userEvent.tab();
    await expect(radio(canvas, "Day")).toHaveFocus();
    await userEvent.keyboard("{ArrowRight}");
    await expect(args.onChange).toHaveBeenLastCalledWith("Week");
    await waitFor(() => expect(radio(canvas, "Week")).toBeChecked());
  },
};

export const LabelsOfItsOwn: Story = {
  args: {
    data: [
      { value: "list", label: "As a list" },
      { value: "board", label: "As a board" },
    ],
  },
  play: async ({ canvas }) => {
    await expect(radio(canvas, "As a list")).toBeChecked();
  },
};

export const Disabled: Story = {
  args: { disabled: true, onChange: fn() },
  play: async ({ args, canvas }) => {
    await expect(radio(canvas, "Day")).toBeDisabled();
    await userEvent.click(radio(canvas, "Week"));
    await expect(args.onChange).not.toHaveBeenCalled();
  },
};

export const OneDisabled: Story = {
  args: { data: weekOff },
  play: async ({ canvas }) => {
    await expect(radio(canvas, "Week")).toBeDisabled();
    await expect(radio(canvas, "Month")).toBeEnabled();
  },
};

export const ReadOnly: Story = {
  args: { readOnly: true, onChange: fn() },
  play: async ({ args, canvas }) => {
    await userEvent.click(radio(canvas, "Week"));
    await waitFor(() => expect(radio(canvas, "Day")).toBeChecked());
    await expect(args.onChange).not.toHaveBeenCalled();
  },
};

const labelsOf =
  (height: string): Story["play"] =>
  async ({ canvasElement }) => {
    await expect(getComputedStyle(firstIn(canvasElement, "label")).height).toBe(height);
  };

export const ExtraSmall: Story = { args: { size: "xs" }, play: labelsOf("24px") };

export const Small: Story = { args: { size: "sm" }, play: labelsOf("32px") };

export const Medium: Story = { args: { size: "md" }, play: labelsOf("40px") };

export const Large: Story = { args: { size: "lg" }, play: labelsOf("44px") };

export const ExtraLarge: Story = { args: { size: "xl" }, play: labelsOf("48px") };

export const FullWidth: Story = {
  args: { fullWidth: true },
  play: async ({ canvasElement }) => {
    await expect(firstIn(canvasElement, "root")).toHaveAttribute("data-full-width");
  },
};

export const AsWideAsItsSegments: Story = {
  args: { fullWidth: false },
  play: async ({ canvasElement }) => {
    await expect(firstIn(canvasElement, "root")).not.toHaveAttribute("data-full-width");
  },
};

export const Vertical: Story = {
  args: { orientation: "vertical" },
  play: async ({ canvasElement }) => {
    const [day, week] = partsIn(canvasElement, "control").map((each) =>
      each.getBoundingClientRect(),
    );
    await expect(week?.top).toBeGreaterThan(day?.top ?? 0);
  },
};

export const Horizontal: Story = {
  args: { orientation: "horizontal" },
  play: async ({ canvasElement }) => {
    const [day, week] = partsIn(canvasElement, "control").map((each) =>
      each.getBoundingClientRect(),
    );
    await expect(week?.top).toBe(day?.top);
  },
};

export const Square: Story = {
  args: { radius: "sm" },
  play: async ({ canvasElement }) => {
    const { borderTopLeftRadius } = getComputedStyle(firstIn(canvasElement, "root"));
    await expect(Number.parseFloat(borderTopLeftRadius)).toBeLessThan(28);
  },
};

export const Coloured: Story = {
  args: { color: "orange" },
  play: async ({ canvasElement }) => {
    const mark = () => getComputedStyle(firstIn(canvasElement, "indicator")).backgroundColor;
    await waitFor(() => expect(mark()).not.toBe("rgba(0, 0, 0, 0)"));
  },
};

export const BlackOnItsColour: Story = {
  args: { color: "#ffd43b", autoContrast: true },
  play: async ({ canvasElement }) => {
    await waitFor(() =>
      expect(getComputedStyle(firstIn(canvasElement, "label")).color).toMatch(
        /\(0, 0, 0\)| 0 0 0\)/,
      ),
    );
  },
};

export const WhiteOnItsColour: Story = {
  args: { color: "#1d4ed8", autoContrast: false },
  play: async ({ canvasElement }) => {
    const { color } = getComputedStyle(firstIn(canvasElement, "label"));
    await expect(color).not.toBe(getComputedStyle(canvasElement).color);
  },
};

export const WithLines: Story = {
  args: { withItemsBorders: true },
  play: async ({ canvasElement }) => {
    await expect(linesIn(canvasElement)).toBe(1);
  },
};

export const WithoutLines: Story = {
  args: { withItemsBorders: false },
  play: async ({ canvasElement }) => {
    await expect(linesIn(canvasElement)).toBe(0);
  },
};

export const Slowly: Story = {
  args: { transitionDuration: 500, transitionTimingFunction: "linear" },
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(partsIn(canvasElement, "indicator")).toHaveLength(1));
    const { transitionTimingFunction } = getComputedStyle(firstIn(canvasElement, "indicator"));
    await expect(transitionTimingFunction).toBe("linear");
  },
};

export const LongerThanItsPlace: Story = {
  args: {
    "aria-label": "Season",
    data: ["Early spring", "Late spring", "Summer", "Autumn", "Winter"],
    w: 240,
  },
  play: async ({ canvas, canvasElement }) => {
    const root = firstIn(canvasElement, "root");
    await expect(root.scrollWidth).toBeGreaterThan(root.clientWidth);
    await userEvent.click(radio(canvas, "Winter"));
    await waitFor(() => expect(root.scrollLeft).toBeGreaterThan(0));
  },
};
