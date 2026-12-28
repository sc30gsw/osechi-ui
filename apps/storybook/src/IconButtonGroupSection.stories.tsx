import { IconButton, IconButtonGroup, IconButtonGroupSection } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect } from "storybook/test";
import { everyValueOf } from "#/every-value.tsx";
import { eachVariantNamed, plainVariants } from "#/variant-plays.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";

const meta = {
  component: IconButtonGroupSection,
  argTypes: argTypesOf(IconButtonGroupSection),
  args: {
    children: "42",
  },
} satisfies ComponentMeta<typeof IconButtonGroupSection>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText("42")).toBeVisible();
  },
};

export const InsideGroup: Story = {
  render: () => (
    <IconButtonGroup aria-label="Counter">
      <IconButton variant="default">-</IconButton>
      <IconButtonGroupSection variant="default">42</IconButtonGroupSection>
      <IconButton variant="default">+</IconButton>
    </IconButtonGroup>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("group", { name: "Counter" })).toBeVisible();
    await expect(canvas.getByText("42")).toBeVisible();
  },
};

export const InputSizeInsideGroup: Story = {
  render: () => (
    <IconButtonGroup aria-label="Input size counter">
      <IconButton variant="default" size="input-md">
        -
      </IconButton>
      <IconButtonGroupSection size="input-md">42</IconButtonGroupSection>
      <IconButton variant="default" size="input-md">
        +
      </IconButton>
    </IconButtonGroup>
  ),
  play: async ({ canvas }) => {
    const group = canvas.getByRole("group", { name: "Input size counter" });
    const heights = [...group.children].map((child) => child.getBoundingClientRect().height);
    await expect(heights).toEqual([40, 40, 40]);
  },
};

export const Colored: Story = {
  args: { color: "red", size: "lg", radius: "xl" },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("42")).toBeVisible();
  },
};

export const GivenGradient: Story = {
  args: { variant: "gradient", gradient: { from: "grape", to: "orange", deg: 135 } },
  play: async ({ canvas }) => {
    await expect(getComputedStyle(canvas.getByText("42")).backgroundImage).toMatch(
      /^linear-gradient\(135deg, /,
    );
  },
};

const everyVariant = everyValueOf(meta, "variant", {
  alike: [
    {
      values: ["subtle", "transparent"],
      because: { kind: "design", reason: "subtle differs from transparent only while hovered" },
    },
  ],
});
export const EveryVariant: Story = { ...everyVariant, play: everyVariant.play };

const lightColour = "oklch(0.92 0.1 95)";
const darkColour = "oklch(0.4 0.12 260)";
const white = "rgb(255, 255, 255)";

export const ContrastingText: Story = {
  args: { variant: "filled", color: lightColour, autoContrast: true },
  play: async ({ canvas }) => {
    await expect(getComputedStyle(canvas.getByText("42")).color).not.toBe(white);
  },
};

export const WhiteText: Story = {
  args: { variant: "filled", color: darkColour, autoContrast: false },
  play: async ({ canvas }) => {
    await expect(getComputedStyle(canvas.getByText("42")).color).toBe(white);
  },
};

const namedVariants = eachVariantNamed(plainVariants, (variant) => (
  <IconButtonGroupSection variant={variant}>{variant}</IconButtonGroupSection>
));
export const EachVariantIsNamedOnTheRoot: Story = { ...namedVariants, play: namedVariants.play };
