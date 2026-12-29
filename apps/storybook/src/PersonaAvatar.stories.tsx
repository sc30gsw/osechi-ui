import { Group, Persona, type PersonaAvatarProps } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect } from "storybook/test";
import { configuratorOf } from "#/configurator-story.tsx";
import { everyValueOf } from "#/every-value.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const photo =
  "data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%2240%22%20height%3D%2240%22%3E%3Crect%20width%3D%2240%22%20height%3D%2240%22%20fill%3D%22%230b7285%22%2F%3E%3C%2Fsvg%3E";

const meta = {
  component: Persona.Avatar,
  argTypes: argTypesOf(Persona.Avatar),
  args: {},
  render: (args: PersonaAvatarProps) => (
    <Persona name="Ada Lovelace">
      <Persona.Avatar {...args} />
      <Persona.Text>Ada Lovelace</Persona.Text>
    </Persona>
  ),
} satisfies ComponentMeta<typeof Persona.Avatar>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText("AL").parentElement).toHaveAttribute("aria-hidden", "true");
  },
};

export const OwnNameAndSize: Story = {
  args: { name: "Grace Hopper", size: "xl", radius: "md", color: "teal" },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("GH").offsetWidth).toBe(56);
    await expect(getComputedStyle(canvas.getByText("GH")).borderTopLeftRadius).toBe("6px");
  },
};

export const Picture: Story = {
  args: { src: photo, alt: "Ada at her desk", imageProps: { loading: "lazy" } },
  play: async ({ canvas }) => {
    const picture = canvas.getByRole("img", { name: "Ada at her desk" });
    await expect(picture).toHaveAttribute("loading", "lazy");
  },
};

export const OwnContent: Story = {
  render: () => (
    <Persona name="Support">
      <Persona.Avatar color="teal">24h</Persona.Avatar>
      <Persona.Text>Support</Persona.Text>
    </Persona>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByText("24h")).toBeVisible();
  },
};

export const ColorsOfTheName: Story = {
  args: { allowedInitialsColors: ["teal"] },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("AL").parentElement).toHaveClass("osechic-teal");
  },
};

export const GivenGradient: Story = {
  args: { variant: "gradient", gradient: { from: "grape", to: "violet", deg: 135 } },
  play: async ({ canvas }) => {
    await expect(getComputedStyle(canvas.getByText("AL")).backgroundImage).toMatch(
      /^linear-gradient\(135deg, /,
    );
  },
};

export const AutoContrast: Story = {
  render: () => (
    <Group>
      <Persona name="Ada Lovelace">
        <Persona.Avatar variant="filled" color="yellow" autoContrast />
      </Persona>
      <Persona name="John Mol">
        <Persona.Avatar variant="filled" color="oklch(0.45 0.15 260)" autoContrast={false} />
      </Persona>
    </Group>
  ),
  play: async ({ canvas }) => {
    const colorOf = (text: string) => getComputedStyle(canvas.getByText(text)).color;
    await expect(colorOf("AL")).not.toBe(colorOf("JM"));
    await expect(colorOf("JM")).toBe("rgb(255, 255, 255)");
  },
};

const everyVariant = everyValueOf(meta, "variant");
export const EveryVariant: Story = {
  ...everyVariant,
  args: { color: "blue" },
  play: everyVariant.play,
};

const everyUnstyled = everyValueOf(meta, "unstyled");
export const EveryUnstyled: Story = { ...everyUnstyled, play: everyUnstyled.play };
