import { SwipeActions } from "@osechi/animated";
import { expect, fn, userEvent, waitFor } from "storybook/test";
import { argTypesOf } from "virtual:story-controls";
import { configuratorOf } from "#/configurator-story.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { showsItsActions } from "#/swipe-actions-plays.ts";

const meta = {
  component: SwipeActions.Action,
  argTypes: argTypesOf(SwipeActions.Action),
  args: { children: "Delete", color: "red" },
  render: (args) => (
    <SwipeActions
      aria-label="Inbox"
      rowDescription="Press the left or the right arrow for actions"
      defaultOpened={{ value: "ann", side: "end" }}
      w={360}
    >
      <SwipeActions.Row value="ann">
        <SwipeActions.Content p="md">A message from Ann</SwipeActions.Content>
        <SwipeActions.Actions side="end">
          <SwipeActions.Action {...args} />
        </SwipeActions.Actions>
      </SwipeActions.Row>
    </SwipeActions>
  ),
} satisfies ComponentMeta<typeof SwipeActions.Action>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  args: { onClick: fn() },
  play: async ({ args, canvas }) => {
    const action = canvas.getByRole("button", { name: "Delete" });
    await showsItsActions(action, true);
    await userEvent.click(action);
    await expect(args.onClick).toHaveBeenCalledOnce();
    await showsItsActions(action, false);
  },
};

export const MakesTheRowLeave: Story = {
  args: { onRowLeaveEnd: fn() },
  play: async ({ args, canvas }) => {
    const action = canvas.getByRole("button", { name: "Delete" });
    await showsItsActions(action, true);
    await userEvent.click(action);
    await expect(canvas.getByRole("listitem")).toHaveAttribute("data-leaving");
    await expect(args.onRowLeaveEnd).not.toHaveBeenCalled();
    await waitFor(() => expect(args.onRowLeaveEnd).toHaveBeenCalledOnce());
    await waitFor(() => expect(canvas.getByRole("listitem")).not.toHaveAttribute("data-leaving"));
    await showsItsActions(action, false);
  },
};

export const WithAnIcon: Story = {
  render: (args) =>
    meta.render({
      ...args,
      get leftSection() {
        return <span aria-hidden="true">✕</span>;
      },
    }),
  play: async ({ canvas }) => {
    await showsItsActions(canvas.getByRole("button", { name: "Delete" }), true);
  },
};

export const IconAlone: Story = {
  args: { "aria-label": "Delete" },
  render: (args) =>
    meta.render({
      ...args,
      get children() {
        return <span aria-hidden="true">✕</span>;
      },
    }),
  play: async ({ canvas }) => {
    await showsItsActions(canvas.getByRole("button", { name: "Delete" }), true);
  },
};

export const PrimaryColour: Story = {
  args: { children: "Archive", color: undefined },
  play: async ({ canvas }) => {
    await showsItsActions(canvas.getByRole("button", { name: "Archive" }), true);
  },
};

export const ColourOfItsOwn: Story = {
  args: { children: "Flag", color: "#7c3aed" },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "Flag" })).toHaveStyle({
      backgroundColor: "rgb(124, 58, 237)",
    });
  },
};
