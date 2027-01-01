import { Splitter } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect } from "storybook/test";
import { configuratorOf } from "#/configurator-story.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const look = { bg: "surface", p: "sm" } as const;

const meta = {
  component: Splitter.Pane,
  argTypes: argTypesOf(Splitter.Pane),
  args: { children: "Files", defaultSize: 40, "aria-label": "Files", ...look },
  render: (args) => (
    <Splitter h={200}>
      <Splitter.Pane {...args} />
      <Splitter.Pane defaultSize={60} {...look}>
        Editor
      </Splitter.Pane>
    </Splitter>
  ),
} satisfies ComponentMeta<typeof Splitter.Pane>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

const sizeAfter =
  (keys: string, size: string): NonNullable<Story["play"]> =>
  async ({ canvas, userEvent }) => {
    const handle = canvas.getByRole("separator", { name: "Files" });
    handle.focus();
    await userEvent.keyboard(keys);
    await expect(handle).toHaveAttribute("aria-valuenow", size);
  };

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("separator")).toHaveAttribute("aria-valuenow", "40");
  },
};

export const InPixels: Story = {
  args: { defaultSize: "240px" },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Files").getBoundingClientRect().width).toBe(240);
  },
};

export const Min: Story = { args: { min: 30 }, play: sizeAfter("{Home}", "30") };

export const Max: Story = { args: { max: 60 }, play: sizeAfter("{End}", "60") };

export const Collapsed: Story = {
  args: { collapsible: true, min: 20 },
  play: async (context) => {
    await sizeAfter("{Enter}", "0")(context);
    await expect(context.canvas.getByText("Files")).toHaveAttribute("data-collapsed");
  },
};

export const NotCollapsible: Story = {
  args: { collapsible: false, min: 20 },
  play: sizeAfter("{Enter}", "40"),
};

export const CollapseThreshold: Story = {
  args: { collapsible: true, min: 30, collapseThreshold: 25 },
  play: async (context) => {
    await sizeAfter("{Shift>}{ArrowLeft}{/Shift}", "30")(context);
    await sizeAfter("{Shift>}{ArrowLeft}{/Shift}", "0")(context);
  },
};
