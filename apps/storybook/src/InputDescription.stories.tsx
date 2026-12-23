import { InputDescription } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";

const meta = {
  component: InputDescription,
  argTypes: argTypesOf(InputDescription),
  args: { children: "A description message" },
} satisfies ComponentMeta<typeof InputDescription>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText("A description message").tagName).toBe("P");
  },
};

export const Sized: Story = {
  args: { size: "lg" },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("A description message")).toHaveAttribute("data-size", "lg");
  },
};

export const AsADiv: Story = {
  render: () => <InputDescription component="div">A description message</InputDescription>,
  play: async ({ canvas }) => {
    await expect(canvas.getByText("A description message").tagName).toBe("DIV");
  },
};

export const RenderedAsASection: Story = {
  render: () => (
    <InputDescription renderRoot={(root) => <section {...root} />}>
      A description message
    </InputDescription>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByText("A description message").tagName).toBe("SECTION");
  },
};
