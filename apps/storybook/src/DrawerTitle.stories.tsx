import { Drawer } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect, within } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";
import { afterOpening } from "#/modal-plays.ts";
import { DrawerScene } from "#/drawer-scene.tsx";

const meta = {
  component: Drawer.Title,
  argTypes: argTypesOf(Drawer.Title),
  render: (args) => <DrawerScene title={args} />,
} satisfies ComponentMeta<typeof Drawer.Title>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: afterOpening(async (dialog) => {
    await expect(within(dialog).getByRole("heading", { level: 2 })).toHaveTextContent("Settings");
  }),
};
