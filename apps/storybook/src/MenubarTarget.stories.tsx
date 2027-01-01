import { Menubar } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect, userEvent } from "storybook/test";
import { configuratorOf } from "#/configurator-story.tsx";
import { isFocused, MenubarScene, named, shownList } from "#/menubar-scene.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const meta = {
  component: Menubar.Target,
  argTypes: argTypesOf(Menubar.Target),
  args: { children: "File" },
  render: (args) => <MenubarScene target={args} />,
} satisfies ComponentMeta<typeof Menubar.Target>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Enabled: Story = {
  args: { disabled: false },
  play: async () => {
    await expect(named("File")).toHaveAttribute("aria-haspopup", "menu");
    await userEvent.click(named("File"));
    await shownList("File");
    await expect(named("File")).toHaveAttribute("data-expanded", "true");
  },
};

export const Disabled: Story = {
  args: { disabled: true },
  play: async () => {
    await userEvent.tab();
    await isFocused("Edit");
    await userEvent.keyboard("{Home}");
    await expect(named("Edit")).toHaveFocus();
    await expect(named("File")).toHaveAttribute("aria-disabled", "true");
  },
};
