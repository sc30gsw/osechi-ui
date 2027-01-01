import { Link } from "@osechi/core";
import { SwipeActions } from "@osechi/animated";
import { expect, fn } from "storybook/test";
import { argTypesOf } from "virtual:story-controls";
import { configuratorOf } from "#/configurator-story.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const meta = {
  component: SwipeActions.Content,
  argTypes: argTypesOf(SwipeActions.Content),
  args: { p: "md", children: "A message from Ann" },
  render: (args) => (
    <SwipeActions
      aria-label="Inbox"
      rowDescription="Press the left or the right arrow for actions"
      w={360}
    >
      <SwipeActions.Row value="ann">
        <SwipeActions.Content {...args} />
        <SwipeActions.Actions side="end">
          <SwipeActions.Action color="red">Delete</SwipeActions.Action>
        </SwipeActions.Actions>
      </SwipeActions.Row>
    </SwipeActions>
  ),
} satisfies ComponentMeta<typeof SwipeActions.Content>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText("A message from Ann")).toBeVisible();
  },
};

const opensTheMessage = fn((event: Event) => event.preventDefault());

export const WithALink: Story = {
  render: (args) =>
    meta.render({
      ...args,
      get children() {
        return (
          <Link href="#ann" onClick={opensTheMessage}>
            A message from Ann
          </Link>
        );
      },
    }),
  play: async ({ canvas }) => {
    opensTheMessage.mockClear();
    canvas.getByRole("link").click();
    await expect(opensTheMessage).toHaveBeenCalledOnce();
  },
};
