import { Button, HoverCard, type HoverCardTargetProps } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect, userEvent } from "storybook/test";
import { configuratorOf } from "#/configurator-story.tsx";
import { HoverCardScene, opener, shownCard, target } from "#/hover-card-scene.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const meta = {
  component: HoverCard.Target,
  argTypes: argTypesOf(HoverCard.Target),
  args: { children: undefined },
  render: (args) => (
    <HoverCardScene
      target={
        <HoverCard.Target {...args}>
          {args.children ?? <Button variant="default">{opener}</Button>}
        </HoverCard.Target>
      }
    />
  ),
} satisfies ComponentMeta<typeof HoverCard.Target>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

async function opensTheCard(): Promise<void> {
  await userEvent.hover(target());
  await shownCard();
  await expect(target()).toHaveAttribute("aria-expanded", "true");
}

export const AnElement: Story = {
  args: { class: "person" },
  play: async () => {
    await expect(target()).toHaveClass("person");
    await opensTheCard();
  },
};

export const AFunctionOfItsProps: Story = {
  args: {
    children: (props) => (
      <Button variant="default" {...props}>
        {opener}
      </Button>
    ),
  },
  play: opensTheCard,
};

const says = (popupType: HoverCardTargetProps["popupType"]) => async () => {
  await expect(target()).toHaveAttribute("aria-haspopup", popupType);
};

export const OpensADialog: Story = { args: { popupType: "dialog" }, play: says("dialog") };

export const OpensAGrid: Story = { args: { popupType: "grid" }, play: says("grid") };

export const OpensAListbox: Story = { args: { popupType: "listbox" }, play: says("listbox") };

export const OpensAMenu: Story = { args: { popupType: "menu" }, play: says("menu") };

export const OpensATree: Story = { args: { popupType: "tree" }, play: says("tree") };
