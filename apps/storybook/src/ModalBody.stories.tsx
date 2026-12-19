import { Modal } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect, within } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";
import { afterOpening } from "#/modal-plays.ts";
import { ModalScene } from "#/modal-scene.tsx";

const meta = {
  component: Modal.Body,
  argTypes: argTypesOf(Modal.Body),
  render: (args) => <ModalScene body={args} />,
} satisfies ComponentMeta<typeof Modal.Body>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: afterOpening(async (dialog) => {
    await expect(within(dialog).getByLabelText("Name", { selector: "input" })).toBeVisible();
  }),
};
