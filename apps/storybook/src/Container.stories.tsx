import { Container } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { everyValueOf } from "#/every-value.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";

const meta = {
  component: Container,
  argTypes: argTypesOf(Container),
  args: { children: "Content held to the container's width" },
} satisfies ComponentMeta<typeof Container>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {};

export const Small: Story = {
  args: { size: "xs" },
};

export const Fluid: Story = {
  args: { fluid: true },
};

export const EveryStrategy: Story = {
  ...everyValueOf(meta, "strategy"),
  play: everyValueOf(meta, "strategy").play,
};

export const EveryFluid: Story = {
  ...everyValueOf(meta, "fluid"),
  play: everyValueOf(meta, "fluid").play,
};
