import { Button, ButtonGroup, ButtonGroupSection } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect } from "storybook/test";
import { everyValueOf } from "#/every-value.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";

const meta = {
  component: ButtonGroupSection,
  argTypes: argTypesOf(ButtonGroupSection),
  args: {
    children: "42",
  },
} satisfies ComponentMeta<typeof ButtonGroupSection>;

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
    <ButtonGroup aria-label="Counter">
      <Button variant="default">-</Button>
      <ButtonGroupSection variant="default">42</ButtonGroupSection>
      <Button variant="default">+</Button>
    </ButtonGroup>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("group", { name: "Counter" })).toBeVisible();
    await expect(canvas.getByText("42")).toBeVisible();
  },
};

export const CompactInsideGroup: Story = {
  render: () => (
    <ButtonGroup aria-label="Compact counter">
      <Button variant="default" size="compact-md">
        -
      </Button>
      <ButtonGroupSection size="compact-md">42</ButtonGroupSection>
      <Button variant="default" size="compact-md">
        +
      </Button>
    </ButtonGroup>
  ),
  play: async ({ canvas }) => {
    const group = canvas.getByRole("group", { name: "Compact counter" });
    const heights = [...group.children].map((child) => child.getBoundingClientRect().height);
    await expect(heights).toEqual([36, 36, 36]);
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

const variants = [
  "default",
  "filled",
  "light",
  "outline",
  "subtle",
  "transparent",
  "white",
] as const;

export const EachVariantIsNamedOnTheRoot: Story = {
  render: () => (
    <div>
      {variants.map((variant) => (
        <ButtonGroupSection variant={variant}>{variant}</ButtonGroupSection>
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    for (const variant of variants) {
      await expect(canvas.getByText(variant).closest("[data-variant]")).toHaveAttribute(
        "data-variant",
        variant,
      );
    }
  },
};
