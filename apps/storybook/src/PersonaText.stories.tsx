import { Persona, type PersonaTextProps } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect } from "storybook/test";
import { configuratorOf } from "#/configurator-story.tsx";
import { everyValueOf } from "#/every-value.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const meta = {
  component: Persona.Text,
  argTypes: argTypesOf(Persona.Text),
  args: { children: "Ada Lovelace" },
  render: (args: PersonaTextProps) => (
    <Persona w={200}>
      <Persona.Avatar name="Ada Lovelace" />
      <Persona.Text {...args} />
    </Persona>
  ),
} satisfies ComponentMeta<typeof Persona.Text>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Ada Lovelace")).toHaveAttribute("title", "Ada Lovelace");
  },
};

const everyLevel = everyValueOf(meta, "level", {
  alike: [
    {
      values: ["2", "3", "4"],
      because: { kind: "design", reason: "each line under the name has the same look" },
    },
  ],
});
export const EveryLevel: Story = { ...everyLevel, play: everyLevel.play };

const long = "Ada Lovelace, who wrote the first published program";

export const Cut: Story = {
  args: { children: long },
  play: async ({ canvas }) => {
    const line = canvas.getByText(long);
    await expect(line.scrollWidth).toBeGreaterThan(line.clientWidth);
    await expect(line).toHaveAttribute("title", long);
  },
};

const everyUnstyled = everyValueOf(meta, "unstyled");
export const EveryUnstyled: Story = { ...everyUnstyled, play: everyUnstyled.play };
