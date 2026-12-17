import { Button, Modal, TextInput } from "@osechi/core";
import { createSignal } from "solid-js";
import { argTypesOf } from "virtual:story-controls";
import { expect } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";
import { dialogAfterOpening, opener } from "#/modal-plays.ts";

const meta = {
  component: Modal.Content,
  argTypes: argTypesOf(Modal.Content),
  render: (args) => {
    const [opened, setOpened] = createSignal(false);
    return (
      <>
        <Button onClick={() => setOpened(true)}>{opener}</Button>
        <Modal.Root opened={opened()} onClose={() => setOpened(false)}>
          <Modal.Overlay />
          <Modal.Content {...args}>
            <Modal.Header>
              <Modal.Title>Settings</Modal.Title>
              <Modal.CloseButton />
            </Modal.Header>
            <Modal.Body>
              <TextInput aria-label="Name" />
            </Modal.Body>
          </Modal.Content>
        </Modal.Root>
      </>
    );
  },
} satisfies ComponentMeta<typeof Modal.Content>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: async ({ canvas }) => {
    const dialog = await dialogAfterOpening(canvas);
    await expect(dialog).toHaveAttribute("aria-modal", "true");
  },
};
