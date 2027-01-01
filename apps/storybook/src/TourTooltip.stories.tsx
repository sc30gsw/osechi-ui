import { type FloatingPosition, Tour } from "@osechi/core";
import { merge } from "solid-js";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn, userEvent, waitFor } from "storybook/test";
import { configuratorOf } from "#/configurator-story.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { TourScene } from "#/tour-scene.tsx";
import { drawnPart, isPlacedAt, narrow, opener, partOf, started } from "#/tour-plays.ts";

const meta = {
  component: Tour.Tooltip,
  argTypes: argTypesOf(Tour.Tooltip),
  args: { mounted: true },
  render: (args) => <TourScene tooltip={args} />,
} satisfies ComponentMeta<typeof Tour.Tooltip>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Mounted: Story = {
  args: { mounted: true, position: "right" },
  play: async ({ canvas }) => {
    const tooltip = await started(canvas);
    await expect(tooltip).toBeVisible();
    await expect(tooltip).not.toHaveAttribute("data-centered");
  },
};

export const NotMounted: Story = {
  args: { mounted: false },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: opener }));
    await expect(await waitFor(() => drawnPart("overlay"))).toBeVisible();
    await expect(partOf("tooltip")).toBeNull();
  },
};

export const InTheMiddleOfTheWindow: Story = {
  args: { targetElement: null },
  play: async ({ canvas }) => {
    await expect(await started(canvas)).toHaveAttribute("data-centered");
  },
};

export const WithATransition: Story = {
  args: { transitionProps: { transition: "slide-up", duration: 120, onEntered: fn() } },
  render: (args) => <TourScene keepsItsRoot tooltip={args} />,
  play: async ({ args, canvas }) => {
    await started(canvas);
    await waitFor(() => expect(args.transitionProps?.onEntered).toHaveBeenCalledTimes(1));
  },
};

function placedAt(position: FloatingPosition): Story {
  return {
    tags: ["play-fn"],
    args: { position },
    render: (args) => <TourScene isInTheMiddle tooltip={merge(args, { w: narrow })} />,
    play: isPlacedAt(position),
  };
}

export const AtTop: Story = { ...placedAt("top"), play: placedAt("top").play };
export const AtTopStart: Story = { ...placedAt("top-start"), play: placedAt("top-start").play };
export const AtTopEnd: Story = { ...placedAt("top-end"), play: placedAt("top-end").play };
export const AtRight: Story = { ...placedAt("right"), play: placedAt("right").play };
export const AtRightStart: Story = {
  ...placedAt("right-start"),
  play: placedAt("right-start").play,
};
export const AtRightEnd: Story = { ...placedAt("right-end"), play: placedAt("right-end").play };
export const AtBottom: Story = { ...placedAt("bottom"), play: placedAt("bottom").play };
export const AtBottomStart: Story = {
  ...placedAt("bottom-start"),
  play: placedAt("bottom-start").play,
};
export const AtBottomEnd: Story = { ...placedAt("bottom-end"), play: placedAt("bottom-end").play };
export const AtLeft: Story = { ...placedAt("left"), play: placedAt("left").play };
export const AtLeftStart: Story = { ...placedAt("left-start"), play: placedAt("left-start").play };
export const AtLeftEnd: Story = { ...placedAt("left-end"), play: placedAt("left-end").play };
