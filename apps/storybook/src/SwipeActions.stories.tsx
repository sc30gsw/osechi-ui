import { Group, IconButton, Menu, Text } from "@osechi/core";
import { SwipeActions, type SwipeActionsProps } from "@osechi/animated";
import { createSignal, For } from "solid-js";
import { expect, fn, screen, userEvent, waitFor } from "storybook/test";
import { argTypesOf } from "virtual:story-controls";
import { configuratorOf } from "#/configurator-story.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { drawnIn } from "#/popover-plays.ts";
import { pullRow, showsItsActions } from "#/swipe-actions-plays.ts";

const rowDescription = "Press the left or the right arrow for actions";

function Inbox(props: SwipeActionsProps) {
  const [names, setNames] = createSignal(["Ann", "Ben", "Cem"]);
  const remove = (name: string) => setNames((all) => all.filter((each) => each !== name));
  return (
    <SwipeActions aria-label="Inbox" {...props}>
      <For each={names()}>
        {(name) => (
          <SwipeActions.Row value={name} onFullSwipe={() => remove(name)}>
            <SwipeActions.Actions side="start">
              <SwipeActions.Action color="green.9" onRowLeaveEnd={() => remove(name)}>
                Archive
              </SwipeActions.Action>
            </SwipeActions.Actions>
            <SwipeActions.Content p="md">{`A message from ${name}`}</SwipeActions.Content>
            <SwipeActions.Actions side="end">
              <SwipeActions.Action color="gray">Mute</SwipeActions.Action>
              <SwipeActions.Action color="red" onRowLeaveEnd={() => remove(name)}>
                Delete
              </SwipeActions.Action>
            </SwipeActions.Actions>
          </SwipeActions.Row>
        )}
      </For>
    </SwipeActions>
  );
}

const meta = {
  component: SwipeActions,
  argTypes: argTypesOf(SwipeActions),
  args: { rowDescription, w: 360 },
  render: (args) => <Inbox {...args} />,
} satisfies ComponentMeta<typeof SwipeActions>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Closed: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole("listitem")).toHaveLength(3);
    await expect(canvas.queryByRole("button")).toBeNull();
    await expect(canvas.getAllByRole("listitem")[0]).toHaveAccessibleDescription(rowDescription);
  },
};

export const OpenAtItsEnd: Story = {
  args: { defaultOpened: { value: "Ann", side: "end" } },
  play: async ({ canvas }) => {
    await showsItsActions(canvas.getByRole("button", { name: "Delete" }), true);
    await expect(canvas.getAllByRole("button")).toHaveLength(2);
  },
};

export const OpenAtItsStart: Story = {
  args: { defaultOpened: { value: "Ann", side: "start" } },
  play: async ({ canvas }) => {
    await showsItsActions(canvas.getByRole("button", { name: "Archive" }), true);
    await expect(canvas.getAllByRole("button")).toHaveLength(1);
  },
};

export const HeldOpenByTheApp: Story = {
  args: { opened: { value: "Ann", side: "end" }, onChange: fn() },
  play: async ({ args, canvas }) => {
    await showsItsActions(canvas.getByRole("button", { name: "Delete" }), true);
    await userEvent.click(canvas.getByText("A message from Ann"));
    await expect(args.onChange).toHaveBeenCalledWith(null);
    await expect(
      canvas.getByRole("button", { name: "Delete" }).closest("[data-shown]"),
    ).toBeVisible();
  },
};

export const PulledOpen: Story = {
  args: { onChange: fn() },
  play: async ({ args, canvas }) => {
    await pullRow(canvas.getByText("A message from Ben"), -140);
    await expect(args.onChange).toHaveBeenCalledWith({ value: "Ben", side: "end" });
    await showsItsActions(canvas.getByRole("button", { name: "Delete" }), true);
  },
};

export const PulledAllTheWay: Story = {
  play: async ({ canvas }) => {
    await pullRow(canvas.getByText("A message from Ben"), -300);
    await waitFor(() => expect(canvas.queryByText("A message from Ben")).toBeNull());
    await expect(canvas.getAllByRole("listitem")).toHaveLength(2);
  },
};

export const ByTheKeyboard: Story = {
  play: async ({ canvas }) => {
    await userEvent.tab();
    await userEvent.keyboard("{ArrowLeft}");
    await expect(canvas.getByRole("button", { name: "Mute" })).toHaveFocus();
    await userEvent.keyboard("{ArrowRight}{Enter}");
    await waitFor(() => expect(canvas.queryByText("A message from Ann")).toBeNull());
    await expect(canvas.getAllByRole("listitem")[0]).toHaveFocus();
  },
};

export const WithAMenuAsASecondWay: Story = {
  args: { onChange: fn() },
  render: (args) => (
    <SwipeActions aria-label="Inbox" {...args}>
      <SwipeActions.Row value="ann">
        <SwipeActions.Content p="md">
          <Group justify="space-between">
            <Text>A message from Ann</Text>
            <Menu>
              <Menu.Target>
                <IconButton variant="subtle" aria-label="More for Ann">
                  ⋯
                </IconButton>
              </Menu.Target>
              <Menu.Dropdown>
                <Menu.Item>Mute</Menu.Item>
                <Menu.Item>Delete</Menu.Item>
              </Menu.Dropdown>
            </Menu>
          </Group>
        </SwipeActions.Content>
        <SwipeActions.Actions side="end">
          <SwipeActions.Action color="gray">Mute</SwipeActions.Action>
          <SwipeActions.Action color="red">Delete</SwipeActions.Action>
        </SwipeActions.Actions>
      </SwipeActions.Row>
    </SwipeActions>
  ),
  play: async ({ args, canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "More for Ann" }));
    await drawnIn(await screen.findByRole("menuitem", { name: "Delete" }));
    await expect(args.onChange).not.toHaveBeenCalled();
    await userEvent.keyboard("{Escape}");
  },
};
