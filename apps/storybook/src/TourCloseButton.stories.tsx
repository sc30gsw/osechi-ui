import { Tour } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { merge } from "solid-js";
import { expect, userEvent, within } from "storybook/test";
import { configuratorOf } from "#/configurator-story.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { TourScene } from "#/tour-scene.tsx";
import { drawnPart, isOver, started } from "#/tour-plays.ts";

const meta = {
  component: Tour.CloseButton,
  argTypes: argTypesOf(Tour.CloseButton),
  render: (args) => <TourScene closeButton={args} />,
} satisfies ComponentMeta<typeof Tour.CloseButton>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const EndsTheTour: Story = {
  args: { disabled: false },
  play: async ({ canvas }) => {
    await started(canvas);
    await userEvent.click(drawnPart("closeButton"));
    await isOver();
    await started(canvas);
    await expect(drawnPart("closeButton")).toBeEnabled();
  },
};

export const Disabled: Story = {
  args: { disabled: true },
  play: async ({ canvas }) => {
    await started(canvas);
    await expect(drawnPart("closeButton")).toBeDisabled();
  },
};

export const Subtle: Story = {
  args: { variant: "subtle" },
  play: async ({ canvas }) => {
    await started(canvas);
    await expect(drawnPart("closeButton")).toHaveAttribute("data-variant", "subtle");
  },
};

export const Transparent: Story = {
  args: { variant: "transparent" },
  play: async ({ canvas }) => {
    await started(canvas);
    await expect(drawnPart("closeButton")).toHaveAttribute("data-variant", "transparent");
  },
};

export const LargeWithARadiusAndAnIconSize: Story = {
  args: { size: "lg", radius: "xs", iconSize: 20 },
  play: async ({ canvas }) => {
    await started(canvas);
    await expect(drawnPart("closeButton")).toHaveAttribute("data-size", "lg");
  },
};

export const WithAnIconAndChildren: Story = {
  args: { children: "Leave" },
  render: (args) => meta.render(merge(args, { icon: <span data-testid="given-icon" /> })),
  play: async ({ canvas }) => {
    await started(canvas);
    const close = drawnPart("closeButton");
    await expect(close).toHaveTextContent("Leave");
    await expect(within(close).getByTestId("given-icon")).toBeInTheDocument();
  },
};
