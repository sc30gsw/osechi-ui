import { Group, ThemeIcon } from "@osechi/core";
import { expect } from "storybook/test";
import { argTypesOf } from "virtual:story-controls";
import { configuratorOf } from "#/configurator-story.tsx";
import { everyValueOf } from "#/every-value.tsx";
import { eachVariantNamed } from "#/variant-plays.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const meta = {
  component: ThemeIcon,
  argTypes: argTypesOf(ThemeIcon),
  args: { children: "★" },
} satisfies ComponentMeta<typeof ThemeIcon>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: async ({ canvas }) => {
    const icon = canvas.getByText("★");
    await expect(icon).toHaveAttribute("data-variant", "filled");
    await expect(icon.offsetHeight).toBe(28);
  },
};

const everyVariant = everyValueOf(meta, "variant");
export const EveryVariant: Story = { ...everyVariant, play: everyVariant.play };

const namedVariants = eachVariantNamed(
  ["default", "filled", "light", "outline", "transparent", "white"],
  (variant) => <ThemeIcon variant={variant}>{variant}</ThemeIcon>,
);
export const EachVariantIsNamedOnTheRoot: Story = { ...namedVariants, play: namedVariants.play };

export const Sizes: Story = {
  render: (args) => (
    <Group>
      <ThemeIcon {...args} size="xs" />
      <ThemeIcon {...args} size="sm" />
      <ThemeIcon {...args} size="md" />
      <ThemeIcon {...args} size="lg" />
      <ThemeIcon {...args} size="xl" />
      <ThemeIcon {...args} size={60} />
    </Group>
  ),
  play: async ({ canvas }) => {
    const heights = canvas.getAllByText("★").map((icon) => icon.offsetHeight);
    await expect(heights).toEqual([18, 22, 28, 34, 44, 60]);
  },
};

export const Radii: Story = {
  render: (args) => (
    <Group>
      <ThemeIcon {...args} size="xl" radius={0} />
      <ThemeIcon {...args} size="xl" />
      <ThemeIcon {...args} size="xl" radius={22} />
    </Group>
  ),
  play: async ({ canvas }) => {
    const corners = canvas
      .getAllByText("★")
      .map((icon) => Math.round(Number.parseFloat(getComputedStyle(icon).borderTopLeftRadius)));
    await expect(corners).toEqual([0, 13, 22]);
  },
};

export const GivenColors: Story = {
  render: (args) => (
    <Group>
      <ThemeIcon {...args} color="teal" />
      <ThemeIcon {...args} color="violet.8" />
      <ThemeIcon {...args} variant="light" color="oklch(0.45 0.15 260)" />
    </Group>
  ),
};

export const GivenGradient: Story = {
  args: { variant: "gradient", gradient: { from: "grape", to: "violet", deg: 135 } },
  play: async ({ canvas }) => {
    await expect(getComputedStyle(canvas.getByText("★")).backgroundImage).toMatch(
      /^linear-gradient\(135deg, /,
    );
  },
};

export const AutoContrast: Story = {
  render: (args) => (
    <Group>
      <ThemeIcon {...args} color="yellow" autoContrast />
      <ThemeIcon {...args} color="oklch(0.45 0.15 260)" autoContrast={false} />
    </Group>
  ),
  play: async ({ canvas }) => {
    const [dark, white] = canvas.getAllByText("★").map((icon) => getComputedStyle(icon).color);
    await expect(dark).not.toBe(white);
    await expect(white).toBe("rgb(255, 255, 255)");
  },
};

export const NamedAsAnImage: Story = {
  args: { role: "img", "aria-label": "Favourite" },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("img", { name: "Favourite" })).toBeVisible();
  },
};

export const Unstyled: Story = { args: { unstyled: true } };
