import { Editable, type EditableInputProps } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn, userEvent, waitFor } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";

const meta = {
  component: Editable.Input,
  argTypes: argTypesOf(Editable.Input),
  args: {},
  render: (args: EditableInputProps) => (
    <Editable aria-label="Drink" defaultValue="Green tea" defaultEditing submitMode="none">
      <Editable.Preview />
      <Editable.Input {...args} />
    </Editable>
  ),
} satisfies ComponentMeta<typeof Editable.Input>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  args: { onInput: fn() },
  play: async ({ canvas, args }) => {
    await waitFor(() => expect(canvas.getByRole("textbox", { name: "Drink" })).toHaveFocus());
    await userEvent.keyboard("Water");
    await expect(args.onInput).toHaveBeenCalledTimes(5);
    await expect(canvas.getByRole("textbox")).toHaveValue("Water");
  },
};
