import { Editable, type EditableCancelTriggerProps } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn, userEvent, waitFor } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";

const meta = {
  component: Editable.CancelTrigger,
  argTypes: argTypesOf(Editable.CancelTrigger),
  args: { children: "Cancel" },
  render: (args: EditableCancelTriggerProps) => (
    <Editable aria-label="Drink" defaultValue="Green tea" defaultEditing submitMode="none">
      <Editable.Preview />
      <Editable.Input />
      <Editable.CancelTrigger {...args} />
    </Editable>
  ),
} satisfies ComponentMeta<typeof Editable.CancelTrigger>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  args: { onClick: fn() },
  play: async ({ canvas, args }) => {
    await waitFor(() => expect(canvas.getByRole("textbox")).toHaveFocus());
    await userEvent.keyboard("Water");
    await userEvent.click(canvas.getByRole("button", { name: "Cancel" }));
    await expect(args.onClick).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(canvas.getByRole("button")).toHaveTextContent("Green tea"));
  },
};
