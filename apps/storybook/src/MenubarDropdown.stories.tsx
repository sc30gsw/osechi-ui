import { Menubar } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect } from "storybook/test";
import { configuratorOf } from "#/configurator-story.tsx";
import { MenubarScene, shownList } from "#/menubar-scene.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const meta = {
  component: Menubar.Dropdown,
  argTypes: argTypesOf(Menubar.Dropdown),
  render: (args) => <MenubarScene bar={{ defaultOpenIndex: 0 }} dropdown={args} />,
} satisfies ComponentMeta<typeof Menubar.Dropdown>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const NamedByItsTarget: Story = {
  play: async () => {
    const found = await shownList("File");
    await expect(found).toHaveRole("menu");
    await expect(found).toHaveAccessibleName("File");
  },
};

export const WithItsOwnPadding: Story = {
  args: { p: "xl" },
  play: async () => {
    await expect(getComputedStyle(await shownList("File")).paddingTop).toBe("32px");
  },
};
