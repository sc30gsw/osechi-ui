import { Button, ButtonGroup, ButtonGroupSection } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";

const meta = {
  component: ButtonGroupSection,
  argTypes: argTypesOf(ButtonGroupSection),
  args: {
    children: "42",
  },
} satisfies ComponentMeta<typeof ButtonGroupSection>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText("42")).toBeVisible();
  },
};

export const InsideGroup: Story = {
  render: () => (
    <ButtonGroup aria-label="Counter">
      <Button variant="default">-</Button>
      <ButtonGroupSection variant="default">42</ButtonGroupSection>
      <Button variant="default">+</Button>
    </ButtonGroup>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("group", { name: "Counter" })).toBeVisible();
    await expect(canvas.getByText("42")).toBeVisible();
  },
};
