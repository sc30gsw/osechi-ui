import { Button, Transition } from "@osechi/core";
import { createSignal } from "solid-js";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn, userEvent, waitFor } from "storybook/test";
import { everyValueOf } from "#/every-value.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";

const content = "Shown while mounted";
const restsAlike = {
  kind: "design",
  reason:
    "shown, these transitions rest at the same styles; they differ while entering and exiting",
} as const;

const meta = {
  component: Transition,
  argTypes: argTypesOf(Transition),
  args: {
    mounted: true,
    children: (style) => <p style={style()}>{content}</p>,
  },
  render: (args) => {
    const [mounted, setMounted] = createSignal(args.mounted);
    return (
      <>
        <Button onClick={() => setMounted((shown) => !shown)}>Toggle</Button>
        <Transition {...args} mounted={mounted()} />
      </>
    );
  },
} satisfies ComponentMeta<typeof Transition>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Shown: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText(content)).toBeVisible();
  },
};

export const EntersAndExitsCallingItsHandlers: Story = {
  args: {
    mounted: false,
    duration: 50,
    onEnter: fn(),
    onEntered: fn(),
    onExit: fn(),
    onExited: fn(),
  },
  play: async ({ args, canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Toggle" }));
    await waitFor(() => expect(args.onEntered).toHaveBeenCalledOnce());
    await expect(args.onEnter).toHaveBeenCalledOnce();
    await expect(canvas.getByText(content)).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "Toggle" }));
    await waitFor(() => expect(args.onExited).toHaveBeenCalledOnce());
    await expect(args.onExit).toHaveBeenCalledOnce();
    await expect(canvas.queryByText(content)).toBeNull();
  },
};

export const EveryMounted: Story = everyValueOf(meta, "mounted");

export const EveryKeepMounted: Story = everyValueOf(meta, "keepMounted", {
  args: { mounted: false },
});

export const EveryTransition: Story = everyValueOf(meta, "transition", {
  alike: [
    { values: ["fade-up", "fade-down", "fade-left", "fade-right"], because: restsAlike },
    { values: ["scale", "scale-y", "skew-up", "rotate-right", "slide-down"], because: restsAlike },
    { values: ["skew-down", "rotate-left", "slide-up"], because: restsAlike },
    { values: ["scale-x", "slide-left"], because: restsAlike },
  ],
});
