import { InputSuccess } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";

const meta = {
  component: InputSuccess,
  argTypes: argTypesOf(InputSuccess),
  args: { children: "A success message" },
} satisfies ComponentMeta<typeof InputSuccess>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText("A success message").tagName).toBe("P");
  },
};

export const Sized: Story = {
  args: { size: "lg" },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("A success message")).toHaveAttribute("data-size", "lg");
  },
};

export const AsADiv: Story = {
  render: () => <InputSuccess component="div">A success message</InputSuccess>,
  play: async ({ canvas }) => {
    await expect(canvas.getByText("A success message").tagName).toBe("DIV");
  },
};

export const RenderedAsASection: Story = {
  render: () => (
    <InputSuccess renderRoot={(root) => <section {...root} />}>A success message</InputSuccess>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByText("A success message").tagName).toBe("SECTION");
  },
};
