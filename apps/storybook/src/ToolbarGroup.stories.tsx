import { Toolbar } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect } from "storybook/test";
import { configuratorOf } from "#/configurator-story.tsx";

import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const meta = {
  component: Toolbar.Group,
  argTypes: argTypesOf(Toolbar.Group),
  args: { "aria-label": "Text style" },
  render: (args) => (
    <Toolbar aria-label="Text formatting">
      <Toolbar.Group {...args}>
        <Toolbar.Toggle aria-label="Bold">B</Toolbar.Toggle>
        <Toolbar.Toggle aria-label="Italic">I</Toolbar.Toggle>
        <Toolbar.Toggle aria-label="Underline">U</Toolbar.Toggle>
      </Toolbar.Group>
    </Toolbar>
  ),
} satisfies ComponentMeta<typeof Toolbar.Group>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("group")).toHaveAccessibleName("Text style");
    const middle = canvas.getByRole("button", { name: "Italic" });
    await expect(getComputedStyle(middle).borderRadius).toBe("0px");
  },
};
