import { Editable, type EditableAreaProps } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";

const meta = {
  component: Editable.Area,
  argTypes: argTypesOf(Editable.Area),
  args: {},
  render: (args: EditableAreaProps) => (
    <Editable aria-label="Drink" defaultValue="Green tea">
      <Editable.Area {...args}>
        <Editable.Preview />
        <Editable.Input />
      </Editable.Area>
    </Editable>
  ),
} satisfies ComponentMeta<typeof Editable.Area>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  args: { "data-testid": "area" },
  play: async ({ canvas }) => {
    await expect(canvas.getByTestId("area")).toHaveTextContent("Green tea");
  },
};
