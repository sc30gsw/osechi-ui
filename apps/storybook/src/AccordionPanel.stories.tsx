import { Accordion } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn, userEvent, waitFor } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";

const meta = {
  component: Accordion.Panel,
  argTypes: argTypesOf(Accordion.Panel),
  args: { children: "Returns panel" },
  render: (args) => (
    <Accordion defaultValue="shipping" transitionDuration={50}>
      <Accordion.Item value="shipping">
        <Accordion.Control>Shipping</Accordion.Control>
        <Accordion.Panel>Shipping panel</Accordion.Panel>
      </Accordion.Item>
      <Accordion.Item value="returns">
        <Accordion.Control>Returns</Accordion.Control>
        <Accordion.Panel {...args} />
      </Accordion.Item>
    </Accordion>
  ),
} satisfies ComponentMeta<typeof Accordion.Panel>;

export default meta;

type Story = ComponentStory<typeof meta>;

type Canvas = Parameters<NonNullable<Story["play"]>>[0]["canvas"];

const settling = { timeout: 3000 };

function returnsControl(canvas: Canvas): HTMLElement {
  return canvas.getByRole("button", { name: "Returns" });
}

function closedPanelDisplay(display: string): Story["play"] {
  return async ({ canvas }) => {
    const panel = canvas.getByText("Returns panel").parentElement;
    await expect(panel).toHaveAttribute("hidden");
    await expect(panel?.style.display).toBe(display);
  };
}

export const Configurator: Story = configuratorOf(meta);

export const KeptMountedWhileClosed: Story = {
  args: { keepMounted: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Returns panel")).not.toBeVisible();
  },
};

export const RemovedWhileClosed: Story = {
  args: { keepMounted: false },
  play: async ({ canvas }) => {
    await expect(canvas.queryByText("Returns panel")).toBeNull();
  },
};

export const KeptInActivity: Story = {
  args: { keepMounted: true, keepMountedMode: "activity" },
  play: closedPanelDisplay(""),
};

export const KeptByDisplayNone: Story = {
  args: { keepMounted: true, keepMountedMode: "display-none" },
  play: closedPanelDisplay("none"),
};

export const CallsNoHandlerWhenAnotherItemChanges: Story = {
  args: { onTransitionStart: fn(), onTransitionEnd: fn() },
  play: async ({ args, canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Shipping" }));
    await waitFor(() => expect(canvas.getByText("Shipping panel")).not.toBeVisible(), settling);
    await expect(args.onTransitionStart).not.toHaveBeenCalled();
    await expect(args.onTransitionEnd).not.toHaveBeenCalled();
  },
};

export const OpensAndClosesCallingItsHandlersOnce: Story = {
  args: { onTransitionStart: fn(), onTransitionEnd: fn() },
  play: async ({ args, canvas }) => {
    await userEvent.click(returnsControl(canvas));
    await expect(args.onTransitionStart).toHaveBeenCalledOnce();
    await waitFor(() => expect(args.onTransitionEnd).toHaveBeenCalledOnce(), settling);
    await waitFor(() => expect(canvas.getByText("Returns panel")).toBeVisible(), settling);
    await userEvent.click(returnsControl(canvas));
    await expect(args.onTransitionStart).toHaveBeenCalledTimes(2);
    await waitFor(() => expect(args.onTransitionEnd).toHaveBeenCalledTimes(2), settling);
  },
};
