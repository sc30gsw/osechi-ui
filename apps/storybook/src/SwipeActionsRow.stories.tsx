import { SwipeActions } from "@osechi/animated";
import { expect, fn, waitFor } from "storybook/test";
import { argTypesOf } from "virtual:story-controls";
import { configuratorOf } from "#/configurator-story.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { pullRow, showsItsActions } from "#/swipe-actions-plays.ts";

const meta = {
  component: SwipeActions.Row,
  argTypes: argTypesOf(SwipeActions.Row),
  args: { value: "Ann" },
  render: (args) => (
    <SwipeActions
      aria-label="Inbox"
      rowDescription="Press the left or the right arrow for actions"
      w={360}
    >
      <SwipeActions.Row {...args}>
        <SwipeActions.Content p="md">{`A message from ${args.value}`}</SwipeActions.Content>
        <SwipeActions.Actions side="end">
          <SwipeActions.Action color="red">Delete</SwipeActions.Action>
        </SwipeActions.Actions>
      </SwipeActions.Row>
    </SwipeActions>
  ),
} satisfies ComponentMeta<typeof SwipeActions.Row>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("button")).toBeNull();
    await expect(canvas.getByRole("listitem")).toHaveAttribute("tabindex", "0");
  },
};

export const OpensOnALongPull: Story = {
  args: { disabled: false },
  play: async ({ canvas }) => {
    await pullRow(canvas.getByText("A message from Ann"), -300);
    await showsItsActions(canvas.getByRole("button", { name: "Delete" }), true);
  },
};

export const ComesBackWhenTheAppKeepsIt: Story = {
  args: { onFullSwipe: fn() },
  play: async ({ args, canvas }) => {
    await pullRow(canvas.getByText("A message from Ann"), -300);
    await waitFor(() => expect(args.onFullSwipe).toHaveBeenCalledWith("end"));
    await waitFor(() => expect(canvas.getByRole("listitem")).not.toHaveAttribute("data-leaving"));
  },
};

export const Disabled: Story = {
  args: { disabled: true },
  play: async ({ canvas }) => {
    await pullRow(canvas.getByText("A message from Ann"), -300);
    await expect(canvas.queryByRole("button")).toBeNull();
    await expect(canvas.getByRole("listitem")).not.toHaveAttribute("tabindex");
  },
};
