import { InputError } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";

const meta = {
  component: InputError,
  argTypes: argTypesOf(InputError),
  args: { children: "An error message" },
} satisfies ComponentMeta<typeof InputError>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText("An error message").tagName).toBe("P");
  },
};

export const Sized: Story = {
  args: { size: "lg" },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("An error message")).toHaveAttribute("data-size", "lg");
  },
};

export const AsADiv: Story = {
  render: () => <InputError component="div">An error message</InputError>,
  play: async ({ canvas }) => {
    await expect(canvas.getByText("An error message").tagName).toBe("DIV");
  },
};

export const RenderedAsASection: Story = {
  render: () => (
    <InputError renderRoot={(root) => <section {...root} />}>An error message</InputError>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByText("An error message").tagName).toBe("SECTION");
  },
};
