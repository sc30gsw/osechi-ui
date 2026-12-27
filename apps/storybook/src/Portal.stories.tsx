import { Portal } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect, waitFor } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";
import { givingRefTheNode, inANodeOfItsOwn } from "#/story-plays.ts";

const content = "Rendered in a node of the body";

const meta = {
  component: Portal,
  argTypes: argTypesOf(Portal),
  args: { children: undefined },
  render: (args) => (
    <>
      <p>The portal stands here and renders nowhere in this paragraph.</p>
      <div id="story-portal-target" data-testid="portal-target" />
      <Portal {...args}>{args.children ?? <span data-testid="portaled">{content}</span>}</Portal>
    </>
  ),
} satisfies ComponentMeta<typeof Portal>;

export default meta;

type Story = ComponentStory<typeof meta>;

const portaled = () => document.querySelector<HTMLElement>("[data-testid=portaled]");

export const Configurator: Story = configuratorOf(meta);

export const SharedNode: Story = {
  args: { reuseTargetNode: true },
  play: async ({ canvas }) => {
    await waitFor(() => expect(portaled()).not.toBeNull());
    await expect(canvas.queryByTestId("portaled")).toBeNull();
    await expect(portaled()?.parentElement).toHaveAttribute("data-osechi-shared-portal-node");
    await expect(portaled()?.parentElement).toHaveAttribute("data-portal", "true");
  },
};

export const SharedNodeTakesNoLook: Story = {
  args: {
    class: "story-portal-look",
    id: "story-portal-look",
    style: { border: "2px dashed currentcolor", padding: "1rem" },
  },
  play: async () => {
    await waitFor(() => expect(portaled()).not.toBeNull());
    const node = portaled()?.parentElement;
    await expect(node).toHaveAttribute("data-osechi-shared-portal-node");
    for (const name of ["class", "id", "style"]) await expect(node).not.toHaveAttribute(name);
  },
};

const own = inANodeOfItsOwn(portaled);

export const OwnNode: Story = { ...own, play: own.play };

export const IntoAnElementBySelector: Story = {
  args: { target: "#story-portal-target" },
  play: async ({ canvas }) => {
    await waitFor(() => expect(canvas.getByTestId("portal-target")).toContainElement(portaled()));
  },
};

export const NowhereWhenNoElementMatches: Story = {
  args: { target: "#no-such-element" },
  play: async () => {
    await expect(portaled()).toBeNull();
  },
};

const givenTheNode = givingRefTheNode(portaled);

export const GivingRefTheNode: Story = { ...givenTheNode, play: givenTheNode.play };
