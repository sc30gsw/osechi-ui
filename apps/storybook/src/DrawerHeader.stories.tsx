import { Drawer } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect, within } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";
import { afterOpening } from "#/modal-plays.ts";
import { DrawerScene } from "#/drawer-scene.tsx";

const meta = {
  component: Drawer.Header,
  argTypes: argTypesOf(Drawer.Header),
  render: (args) => <DrawerScene header={args} />,
} satisfies ComponentMeta<typeof Drawer.Header>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: afterOpening(async (dialog) => {
    await expect(dialog.querySelector("header")).toContainElement(
      within(dialog).getByRole("heading", { name: "Settings" }),
    );
  }),
};
