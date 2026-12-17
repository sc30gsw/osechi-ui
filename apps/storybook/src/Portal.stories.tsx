import { Portal } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn, waitFor } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";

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

export const OwnNode: Story = {
  args: {
    reuseTargetNode: false,
    class: "first second",
    id: "story-own-node",
    style: "margin: 4px",
  },
  play: async () => {
    await waitFor(() => expect(portaled()).not.toBeNull());
    const node = portaled()?.parentElement;
    await expect(node).not.toHaveAttribute("data-osechi-shared-portal-node");
    await expect(node).toHaveAttribute("id", "story-own-node");
    await expect(node).toHaveClass("first", "second");
    await expect(node?.style.margin).toBe("4px");
  },
};

export const IntoAnElementBySelector: Story = {
  args: { target: "#story-portal-target" },
  play: async ({ canvas }) => {
    await waitFor(() => expect(canvas.getByTestId("portal-target")).toContainElement(portaled()));
  },
};

export const IntoANodeWhenNoElementMatches: Story = {
  args: { target: "#no-such-element" },
  play: async () => {
    await waitFor(() => expect(portaled()).not.toBeNull());
    await expect(portaled()?.parentElement?.parentElement).toBe(document.body);
  },
};

export const GivingRefTheNode: Story = {
  args: { reuseTargetNode: false, ref: fn() },
  play: async ({ args }) => {
    await waitFor(() => expect(args.ref).toHaveBeenCalledOnce());
    await expect(args.ref).toHaveBeenCalledWith(portaled()?.parentElement);
  },
};
