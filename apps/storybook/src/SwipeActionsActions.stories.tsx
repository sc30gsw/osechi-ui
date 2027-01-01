import { SwipeActions } from "@osechi/animated";
import { expect } from "storybook/test";
import { argTypesOf } from "virtual:story-controls";
import { configuratorOf } from "#/configurator-story.tsx";
import { everyValueOf } from "#/every-value.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const meta = {
  component: SwipeActions.Actions,
  argTypes: argTypesOf(SwipeActions.Actions),
  args: { side: "end" },
  render: (args) => (
    <SwipeActions
      aria-label="Inbox"
      rowDescription="Press the left or the right arrow for actions"
      opened={{ value: "ann", side: args.side }}
      w={360}
    >
      <SwipeActions.Row value="ann">
        <SwipeActions.Content p="md">A message from Ann</SwipeActions.Content>
        <SwipeActions.Actions {...args}>
          <SwipeActions.Action color="gray">Mute</SwipeActions.Action>
          <SwipeActions.Action color="red">Delete</SwipeActions.Action>
        </SwipeActions.Actions>
      </SwipeActions.Row>
    </SwipeActions>
  ),
} satisfies ComponentMeta<typeof SwipeActions.Actions>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole("button")).toHaveLength(2);
  },
};

export const AtTheStart: Story = {
  args: { side: "start" },
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole("button")).toHaveLength(2);
  },
};

const everySide = everyValueOf(meta, "side", {
  observe: {
    name: "the edge of the row it sits at",
    of: (container) => {
      const actions = container.querySelector(".osechi-SwipeActionsActions-root");
      const row = actions?.parentElement;
      if (!actions || !row) throw new Error("the row has no actions");
      const isAtTheLeft =
        Math.abs(actions.getBoundingClientRect().left - row.getBoundingClientRect().left) < 1;
      return [[isAtTheLeft ? "left" : "right"]];
    },
  },
});
export const EverySide: Story = { ...everySide, play: everySide.play };
