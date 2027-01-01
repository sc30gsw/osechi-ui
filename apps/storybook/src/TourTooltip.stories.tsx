import { Tour } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn, userEvent, waitFor } from "storybook/test";
import { configuratorOf } from "#/configurator-story.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { TourScene } from "#/tour-scene.tsx";
import { drawnPart, opener, partOf, started } from "#/tour-plays.ts";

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
