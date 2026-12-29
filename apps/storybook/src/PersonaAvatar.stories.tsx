import { Persona, type PersonaAvatarProps } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect } from "storybook/test";
import { configuratorOf } from "#/configurator-story.tsx";
import { everyValueOf } from "#/every-value.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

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

const everyVariant = everyValueOf(meta, "variant");
export const EveryVariant: Story = {
  ...everyVariant,
  args: { color: "blue" },
  play: everyVariant.play,
};

const everyUnstyled = everyValueOf(meta, "unstyled");
export const EveryUnstyled: Story = { ...everyUnstyled, play: everyUnstyled.play };
