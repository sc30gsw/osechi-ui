import { Modal } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";
import { afterOpening } from "#/modal-plays.ts";
import { ModalScene } from "#/modal-scene.tsx";

const meta = {
  component: Modal.Content,
  argTypes: argTypesOf(Modal.Content),
  render: (args) => <ModalScene content={args} />,
} satisfies ComponentMeta<typeof Modal.Content>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: afterOpening(async (dialog) => {
    await expect(dialog).toHaveAttribute("aria-modal", "true");
  }),
};
