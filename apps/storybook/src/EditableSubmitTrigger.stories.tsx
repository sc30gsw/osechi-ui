import { Editable, type EditableSubmitTriggerProps } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn, userEvent, waitFor } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";

const meta = {
  component: Editable.SubmitTrigger,
  argTypes: argTypesOf(Editable.SubmitTrigger),
  args: { children: "Save" },
  render: (args: EditableSubmitTriggerProps) => (
    <Editable aria-label="Drink" defaultValue="Green tea" defaultEditing submitMode="none">
      <Editable.Preview />
      <Editable.Input />
      <Editable.SubmitTrigger {...args} />
    </Editable>
  ),
} satisfies ComponentMeta<typeof Editable.SubmitTrigger>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  args: { onClick: fn() },
  play: async ({ canvas, args }) => {
    await waitFor(() => expect(canvas.getByRole("textbox")).toHaveFocus());
    await userEvent.keyboard("Water");
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));
    await expect(args.onClick).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(canvas.getByRole("button")).toHaveTextContent("Water"));
  },
};
