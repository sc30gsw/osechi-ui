import { Toolbar } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect } from "storybook/test";
import { configuratorOf } from "#/configurator-story.tsx";

import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const meta = {
  component: Toolbar.Divider,
  argTypes: argTypesOf(Toolbar.Divider),
  args: {},
  render: (args) => (
    <Toolbar aria-label="Text formatting">
      <Toolbar.Toggle aria-label="Bold">B</Toolbar.Toggle>
      <Toolbar.Divider {...args} />
      <Toolbar.Toggle aria-label="Italic">I</Toolbar.Toggle>
    </Toolbar>
  ),
} satisfies ComponentMeta<typeof Toolbar.Divider>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("separator")).toHaveAttribute("aria-orientation", "vertical");
  },
};

export const InAColumn: Story = {
  render: () => (
    <Toolbar aria-label="Text formatting" orientation="vertical">
      <Toolbar.Toggle aria-label="Bold">B</Toolbar.Toggle>
      <Toolbar.Divider />
      <Toolbar.Toggle aria-label="Italic">I</Toolbar.Toggle>
    </Toolbar>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("separator")).toHaveAttribute("aria-orientation", "horizontal");
  },
};
