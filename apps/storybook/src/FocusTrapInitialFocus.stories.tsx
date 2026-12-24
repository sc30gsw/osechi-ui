import { Button, FocusTrap, Modal } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect, waitFor } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";
import { onPage } from "#/modal-plays.ts";

const meta = {
  component: FocusTrap.InitialFocus,
  argTypes: argTypesOf(FocusTrap.InitialFocus),
  args: { children: "Two buttons" },
  render: (args) => (
    <FocusTrap>
      <div>
        <FocusTrap.InitialFocus {...args} />
        <Button>First</Button>
        <Button>Second</Button>
      </div>
    </FocusTrap>
  ),
} satisfies ComponentMeta<typeof FocusTrap.InitialFocus>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const TakesTheFirstFocus: Story = {
  play: async ({ canvas }) => {
    const start = canvas.getByText("Two buttons");
    await waitFor(() => expect(start).toHaveFocus());
    await expect(start.getBoundingClientRect().width).toBe(1);
  },
};

export const TakesTheFirstFocusOfAModal: Story = {
  args: { children: "Settings body" },
  render: (args) => (
    <Modal opened label="Settings">
      <FocusTrap.InitialFocus {...args} />
      <Button>Save</Button>
    </Modal>
  ),
  play: async () => {
    await waitFor(() => expect(onPage().getByText("Settings body")).toHaveFocus());
  },
};
