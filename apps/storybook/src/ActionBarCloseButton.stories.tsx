import { ActionBar, Box } from "@osechi/core";
import { merge } from "solid-js";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn, screen, within } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";
import { clickedOnceWith } from "#/story-plays.ts";

const meta = {
  component: ActionBar.CloseButton,
  argTypes: argTypesOf(ActionBar.CloseButton),
  args: { "aria-label": "Clear selection", onClick: fn() },
  render: (args) => (
    <Box h={120} style={{ contain: "paint" }}>
      <ActionBar opened withinPortal={false} aria-label="Selected rows">
        3 selected
        <ActionBar.CloseButton {...args} />
      </ActionBar>
    </Box>
  ),
} satisfies ComponentMeta<typeof ActionBar.CloseButton>;

export default meta;

type Story = ComponentStory<typeof meta>;

const button = (name = "Clear selection") => screen.getByRole("button", { name });

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  args: { disabled: false },
  play: clickedOnceWith("Clear selection", { type: "button", "data-variant": "subtle" }),
};

export const Disabled: Story = {
  args: { disabled: true },
  play: async () => {
    await expect(button()).toBeDisabled();
  },
};

export const Subtle: Story = {
  args: { variant: "subtle" },
  play: async () => {
    await expect(button()).toHaveAttribute("data-variant", "subtle");
  },
};

export const Transparent: Story = {
  args: { variant: "transparent" },
  play: async () => {
    await expect(button()).toHaveAttribute("data-variant", "transparent");
  },
};

export const LargeWithARadiusAndAnIconSize: Story = {
  args: { size: "lg", radius: "xs", iconSize: 20 },
  play: async () => {
    await expect(button()).toHaveAttribute("data-size", "lg");
    await expect(getComputedStyle(button()).borderTopLeftRadius).toBe("2px");
    await expect(button().querySelector("svg")?.getBoundingClientRect().width).toBeLessThan(21);
  },
};

export const WithAnIconAndChildren: Story = {
  args: { "aria-label": "Dismiss the bar", children: "Dismiss" },
  render: (args) => meta.render(merge(args, { icon: <span data-testid="given-icon" /> })),
  play: async () => {
    const close = button("Dismiss the bar");
    await expect(close).toHaveTextContent("Dismiss");
    await expect(within(close).getByTestId("given-icon")).toBeInTheDocument();
  },
};
