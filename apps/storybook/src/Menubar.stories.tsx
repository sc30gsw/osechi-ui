import {
  Button,
  createMenubar,
  type FloatingPosition,
  Menubar,
  type MenubarProps,
} from "@osechi/core";
import { Errored } from "solid-js";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn, screen, userEvent } from "storybook/test";
import { configuratorOf } from "#/configurator-story.tsx";
import {
  aWhile,
  isFocused,
  isShut,
  listOf,
  MenubarScene,
  named,
  shownList,
} from "#/menubar-scene.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const meta = {
  component: Menubar,
  argTypes: argTypesOf(Menubar),
  args: { "aria-label": "Document" },
  render: (args: MenubarProps) => <MenubarScene bar={args} />,
} satisfies ComponentMeta<typeof Menubar>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const OpensOnAPress: Story = {
  args: { onOpenChange: fn(), trigger: "click" },
  play: async ({ args }) => {
    await userEvent.hover(named("Edit"));
    await aWhile();
    await expect(listOf("Edit")).toBeNull();
    await userEvent.click(named("File"));
    await shownList("File");
    await userEvent.hover(named("Edit"));
    await shownList("Edit");
    await isShut("File");
    await userEvent.click(named("Edit"));
    await isShut("Edit");
    await expect(args.onOpenChange).toHaveBeenCalledTimes(3);
  },
};

export const OpensUnderThePointer: Story = {
  args: { trigger: "hover" },
  play: async () => {
    await userEvent.hover(named("Edit"));
    await shownList("Edit");
    await userEvent.unhover(named("Edit"));
    await isShut("Edit");
  },
};

export const GoesRound: Story = {
  args: { loop: true },
  play: async () => {
    await userEvent.tab();
    await isFocused("File");
    await userEvent.keyboard("{ArrowLeft}");
    await isFocused("View");
  },
};

export const StopsAtItsEnds: Story = {
  args: { loop: false },
  play: async () => {
    await userEvent.tab();
    await userEvent.keyboard("{End}{ArrowRight}");
    await aWhile();
    await expect(named("View")).toHaveFocus();
  },
};

export const GoesFromMenuToMenuByTheArrows: Story = {
  play: async () => {
    await userEvent.tab();
    await userEvent.keyboard("{ArrowDown}");
    await isFocused("New");
    await userEvent.keyboard("{ArrowRight}");
    await isFocused("Undo");
    await userEvent.keyboard("{Escape}");
    await isFocused("Edit");
  },
};

export const OpenAtFirst: Story = {
  args: { defaultOpenIndex: 1 },
  play: async () => {
    await shownList("Edit");
  },
};

export const HeldOpenByTheApp: Story = {
  args: { openIndex: 0 },
  play: async () => {
    await shownList("File");
    await userEvent.click(named("File"));
    await aWhile();
    await expect(listOf("File")).toBeVisible();
  },
};

export const DrivenFromOutside: Story = {
  render: (args) => {
    const controller = createMenubar();
    return (
      <>
        <Button onClick={() => controller.openMenu(2)}>Show the view menu</Button>
        <Errored fallback="The controller is not one of createMenubar.">
          <MenubarScene bar={{ ...args, controller }} />
        </Errored>
      </>
    );
  },
  play: async () => {
    await userEvent.click(screen.getByRole("button", { name: "Show the view menu" }));
    await shownList("View");
  },
};

function placedAt(position: FloatingPosition): Story {
  return {
    tags: ["play-fn"],
    args: { defaultOpenIndex: 1, position, style: { margin: "9rem 12rem 0", width: "14rem" } },
    play: async () => {
      await expect(await shownList("Edit")).toHaveAttribute("data-position", position);
    },
  };
}

export const AtTop: Story = { ...placedAt("top"), play: placedAt("top").play };

export const AtTopStart: Story = { ...placedAt("top-start"), play: placedAt("top-start").play };

export const AtTopEnd: Story = { ...placedAt("top-end"), play: placedAt("top-end").play };

export const AtRight: Story = { ...placedAt("right"), play: placedAt("right").play };

export const AtRightStart: Story = {
  ...placedAt("right-start"),
  play: placedAt("right-start").play,
};

export const AtRightEnd: Story = { ...placedAt("right-end"), play: placedAt("right-end").play };

export const AtBottom: Story = { ...placedAt("bottom"), play: placedAt("bottom").play };

export const AtBottomStart: Story = {
  ...placedAt("bottom-start"),
  play: placedAt("bottom-start").play,
};

export const AtBottomEnd: Story = { ...placedAt("bottom-end"), play: placedAt("bottom-end").play };

export const AtLeft: Story = { ...placedAt("left"), play: placedAt("left").play };

export const AtLeftStart: Story = { ...placedAt("left-start"), play: placedAt("left-start").play };

export const AtLeftEnd: Story = { ...placedAt("left-end"), play: placedAt("left-end").play };
