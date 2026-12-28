import { Editable, type EditableControlProps } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";

const meta = {
  component: Editable.Control,
  argTypes: argTypesOf(Editable.Control),
  args: {},
  render: (args: EditableControlProps) => (
    <Editable aria-label="Drink" defaultValue="Green tea">
      <Editable.Preview />
      <Editable.Input />
      <Editable.Control {...args}>
        <Editable.EditTrigger>Edit</Editable.EditTrigger>
      </Editable.Control>
    </Editable>
  ),
} satisfies ComponentMeta<typeof Editable.Control>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  args: { "data-testid": "control" },
  play: async ({ canvas }) => {
    await expect(canvas.getByTestId("control")).toHaveTextContent("Edit");
  },
};
