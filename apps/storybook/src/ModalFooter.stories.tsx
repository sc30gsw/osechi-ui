import { Modal } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect, within } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";
import { afterOpening } from "#/modal-plays.ts";
import { ModalScene } from "#/modal-scene.tsx";

const meta = {
  component: Modal.Footer,
  argTypes: argTypesOf(Modal.Footer),
  render: (args) => <ModalScene footer={args} />,
} satisfies ComponentMeta<typeof Modal.Footer>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: afterOpening(async (dialog) => {
    await expect(dialog.querySelector("footer")).toContainElement(
      within(dialog).getByRole("button", { name: "Save" }),
    );
  }),
};
