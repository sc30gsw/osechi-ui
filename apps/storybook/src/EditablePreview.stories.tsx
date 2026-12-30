import { Editable, type EditablePreviewProps } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";

const meta = {
  component: Editable.Preview,
  argTypes: argTypesOf(Editable.Preview),
  args: {},
  render: (args: EditablePreviewProps) => (
    <Editable aria-label="Drink" defaultValue="Green tea">
      <Editable.Preview {...args} />
      <Editable.Input />
    </Editable>
  ),
} satisfies ComponentMeta<typeof Editable.Preview>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "Drink Green tea" })).toBeInTheDocument();
  },
};

export const WithContentOfItsOwn: Story = {
  args: { children: "A drink", "aria-label": "Drink, A drink" },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button")).toHaveTextContent("A drink");
  },
};
