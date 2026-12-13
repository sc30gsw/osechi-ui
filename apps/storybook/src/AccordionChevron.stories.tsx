import { Accordion } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";

const meta = {
  component: Accordion.Chevron,
  argTypes: argTypesOf(Accordion.Chevron),
} satisfies ComponentMeta<typeof Accordion.Chevron>;

export default meta;

type Story = ComponentStory<typeof meta>;

function chevron(canvasElement: HTMLElement): HTMLElement {
  const found = canvasElement.querySelector<HTMLElement>(".osechi-AccordionChevron-root");
  if (found === null) throw new Error("the story renders no chevron");
  return found;
}

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: async ({ canvasElement }) => {
    await expect(chevron(canvasElement).querySelector("svg")).not.toBeNull();
  },
};

export const Sized: Story = {
  args: { size: 32 },
  play: async ({ canvasElement }) => {
    await expect(getComputedStyle(chevron(canvasElement)).width).toBe("32px");
  },
};

export const WithItsOwnGlyph: Story = {
  args: { children: "+" },
  play: async ({ canvasElement }) => {
    await expect(chevron(canvasElement)).toHaveTextContent("+");
  },
};
