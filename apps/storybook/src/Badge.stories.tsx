import { Badge } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect } from "storybook/test";
import { configuratorOf } from "#/configurator-story.tsx";
import { everyValueOf } from "#/every-value.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const meta = {
  component: Badge,
  argTypes: argTypesOf(Badge),
  args: { children: "New" },
} satisfies ComponentMeta<typeof Badge>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText("New").parentElement).toHaveAttribute("data-variant", "filled");
  },
};

const everyVariant = everyValueOf(meta, "variant");
export const EveryVariant: Story = { ...everyVariant, play: everyVariant.play };

const heights = { xs: 16, sm: 20, md: 24, lg: 28, xl: 32 } as const;

export const Sizes: Story = {
  render: () => (
    <div>
      {Object.keys(heights).map((size) => (
        <Badge size={size}>{size}</Badge>
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    for (const [size, height] of Object.entries(heights)) {
      await expect(canvas.getByText(size).parentElement?.offsetHeight).toBe(height);
    }
  },
};

export const Radii: Story = {
  render: () => (
    <div>
      {(["xs", "sm", "md", "lg", "xl"] as const).map((radius) => (
        <Badge size="xl" radius={radius}>
          {radius}
        </Badge>
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    const badge = canvas.getByText("xs").parentElement;
    await expect(badge && getComputedStyle(badge).borderTopLeftRadius).toBe("2px");
  },
};

const everyCircle = everyValueOf(meta, "circle", { args: { children: "7" } });
export const EveryCircle: Story = { ...everyCircle, play: everyCircle.play };

const everyFullWidth = everyValueOf(meta, "fullWidth");
export const EveryFullWidth: Story = { ...everyFullWidth, play: everyFullWidth.play };

const everyUnstyled = everyValueOf(meta, "unstyled");
export const EveryUnstyled: Story = { ...everyUnstyled, play: everyUnstyled.play };

const givenColour = "oklch(0.45 0.15 260)";

export const GivenColors: Story = {
  render: () => (
    <div>
      <Badge color="teal">Teal</Badge>
      <Badge color="violet.8">Given shade</Badge>
      <Badge color={givenColour}>Given colour</Badge>
      <Badge variant="dot" color="grape">
        Grape dot
      </Badge>
    </div>
  ),
  play: async ({ canvas }) => {
    const badge = canvas.getByText("Given colour").parentElement;
    await expect(badge && getComputedStyle(badge).backgroundColor).toBe(givenColour);
  },
};

export const AutoContrast: Story = {
  render: () => (
    <div>
      <Badge color="yellow" autoContrast>
        Dark text
      </Badge>
      <Badge color={givenColour} autoContrast={false}>
        White text
      </Badge>
    </div>
  ),
  play: async ({ canvas }) => {
    const colorOf = (text: string) => getComputedStyle(canvas.getByText(text)).color;
    await expect(colorOf("Dark text")).not.toBe(colorOf("White text"));
    await expect(colorOf("White text")).toBe("rgb(255, 255, 255)");
  },
};

export const GivenGradient: Story = {
  args: { variant: "gradient", gradient: { from: "grape", to: "violet", deg: 135 } },
  play: async ({ canvas }) => {
    const badge = canvas.getByText("New").parentElement;
    await expect(badge && getComputedStyle(badge).backgroundImage).toMatch(
      /^linear-gradient\(135deg, /,
    );
  },
};

export const WithSections: Story = {
  args: { variant: "light", leftSection: "★", rightSection: "3" },
  play: async ({ canvas }) => {
    const label = canvas.getByText("New");
    await expect(label.previousElementSibling).toHaveTextContent("★");
    await expect(label.nextElementSibling).toHaveTextContent("3");
  },
};

export const LongLabel: Story = {
  args: { w: 120, children: "A label too long for its badge", leftSection: "★" },
  play: async ({ canvas }) => {
    const label = canvas.getByText("A label too long for its badge");
    await expect(label.scrollWidth).toBeGreaterThan(label.clientWidth);
    await expect(label.parentElement?.offsetHeight).toBe(24);
  },
};

export const AsALink: Story = {
  render: () => (
    <Badge component="a" href="#as-a-link" size="lg">
      Release notes
    </Badge>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("link", { name: "Release notes" })).toHaveAttribute(
      "href",
      "#as-a-link",
    );
  },
};

export const RenderedAsALink: Story = {
  render: () => (
    <Badge renderRoot={(root) => <a href="#rendered-as-a-link" {...root} />}>Open</Badge>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("link", { name: "Open" })).toHaveAttribute(
      "href",
      "#rendered-as-a-link",
    );
  },
};

const variants = ["default", "dot", "filled", "light", "outline", "transparent", "white"] as const;

export const EachVariantIsNamedOnTheRoot: Story = {
  render: () => (
    <div>
      {variants.map((variant) => (
        <Badge variant={variant}>{variant}</Badge>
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
