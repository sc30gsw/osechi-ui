import { Editable, type EditableTextareaProps } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect, userEvent, waitFor } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";

const meta = {
  component: Editable.Textarea,
  argTypes: argTypesOf(Editable.Textarea),
  args: {},
  render: (args: EditableTextareaProps) => (
    <Editable
      aria-label="Drink"
      defaultValue="Green tea"
      defaultEditing
      multiline
      submitMode="none"
    >
      <Editable.Preview />
      <Editable.Textarea {...args} />
    </Editable>
  ),
} satisfies ComponentMeta<typeof Editable.Textarea>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  args: { rows: 4 },
  play: async ({ canvas }) => {
    await waitFor(() => expect(canvas.getByRole("textbox", { name: "Drink" })).toHaveFocus());
    await userEvent.keyboard("Milk{Enter}Water");
    await expect(canvas.getByRole("textbox")).toHaveValue("Milk\nWater");
  },
};
