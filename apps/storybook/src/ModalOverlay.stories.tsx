import { Modal } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";
import { afterOpening } from "#/modal-plays.ts";
import { ModalScene } from "#/modal-scene.tsx";

const meta = {
  component: Modal.Overlay,
  argTypes: argTypesOf(Modal.Overlay),
  render: (args) => <ModalScene overlay={args} />,
} satisfies ComponentMeta<typeof Modal.Overlay>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: afterOpening(async (dialog) => {
    await expect(dialog.parentElement?.querySelector("[data-slot=dialog-backdrop]")).not.toBeNull();
  }),
};
