import { Box, Divider, type DividerProps, Link } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect, userEvent } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";
import { everyValueOf } from "#/every-value.tsx";

const meta = {
  component: Divider,
  argTypes: argTypesOf(Divider),
  args: { label: "Or continue with" },
  render: (args: DividerProps) => (
    <Box display={args.orientation === "vertical" ? "flex" : "block"}>
      <Box p="sm">First</Box>
      <Divider {...args} data-testid="divider" />
      <Box p="sm">Second</Box>
    </Box>
  ),
} satisfies ComponentMeta<typeof Divider>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("separator", { name: "Or continue with" })).toBeVisible();
  },
};

export const Line: Story = {
  args: { label: undefined },
  play: async ({ canvas }) => {
    const divider = canvas.getByRole("separator");
    await expect(divider).toHaveAttribute("aria-orientation", "horizontal");
    await expect(getComputedStyle(divider).borderTopWidth).toBe("1px");
  },
};

export const Vertical: Story = {
  args: { orientation: "vertical", label: undefined },
  play: async ({ canvas }) => {
    const divider = canvas.getByRole("separator");
    await expect(divider).toHaveAttribute("aria-orientation", "vertical");
    const { width, height } = divider.getBoundingClientRect();
    await expect(width).toBe(1);
    await expect(height).toBeGreaterThan(20);
  },
};

export const VerticalShowsNoLabel: Story = {
  args: { orientation: "vertical" },
  play: async ({ canvas }) => {
    await expect(canvas.queryByText("Or continue with")).toBeNull();
    await expect(canvas.getByRole("separator").getBoundingClientRect().width).toBe(1);
  },
};

export const Dashed: Story = {
  args: { variant: "dashed", size: "md", label: "Dashed" },
  play: async ({ canvas }) => {
    const label = canvas.getByText("Dashed");
    await expect(getComputedStyle(label, "::before").borderTopStyle).toBe("dashed");
  },
};

export const Color: Story = {
  args: { color: "rgb(255, 0, 0)", size: 4, label: undefined },
  play: async ({ canvas }) => {
    const style = getComputedStyle(canvas.getByRole("separator"));
    await expect(style.borderTopColor).toBe("rgb(255, 0, 0)");
    await expect(style.borderTopWidth).toBe("4px");
  },
};

export const Decorative: Story = {
  args: { role: "presentation", label: undefined },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("separator")).toBeNull();
    await expect(canvas.getByTestId("divider")).not.toHaveAttribute("aria-orientation");
  },
};

const everyVariant = everyValueOf(meta, "variant", { args: { size: "md" } });
export const EveryVariant: Story = { ...everyVariant, play: everyVariant.play };

const everyOrientation = everyValueOf(meta, "orientation", { args: { label: undefined } });
export const EveryOrientation: Story = { ...everyOrientation, play: everyOrientation.play };

const everyLabelPosition = everyValueOf(meta, "labelPosition");
export const EveryLabelPosition: Story = { ...everyLabelPosition, play: everyLabelPosition.play };

export const ALinkAsTheLabel: Story = {
  args: { role: "presentation", label: undefined },
  render: (args) => (
    <Divider {...args} label={<Link href="#sign-in">Other ways to sign in</Link>} />
  ),
  play: async ({ canvas }) => {
    await userEvent.tab();
    await expect(canvas.getByRole("link", { name: "Other ways to sign in" })).toHaveFocus();
    await expect(canvas.queryByRole("separator")).toBeNull();
  },
};
