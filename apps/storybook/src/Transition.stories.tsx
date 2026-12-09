import { Button, Transition, type TransitionName } from "@osechi/core";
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

export const ExitsAndEntersCallingItsHandlers: Story = {
  args: {
    duration: 50,
    keepMounted: false,
    onEnter: fn(),
    onEntered: fn(),
    onExit: fn(),
    onExited: fn(),
  },
  play: async ({ args, canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Toggle" }));
    await waitFor(() => expect(args.onExited).toHaveBeenCalledOnce());
    await expect(args.onExit).toHaveBeenCalledOnce();
    await waitFor(() => expect(canvas.queryByText(content)).toBeNull());
    await userEvent.click(canvas.getByRole("button", { name: "Toggle" }));
    await waitFor(() => expect(args.onEntered).toHaveBeenCalledOnce());
    await expect(args.onEnter).toHaveBeenCalledOnce();
    await expect(canvas.getByText(content)).toBeVisible();
  },
};

export const KeptHiddenWhileNotMounted: Story = {
  args: { mounted: false, keepMounted: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(content)).not.toBeVisible();
  },
};

export const FadesItsOpacityOverItsDuration: Story = {
  args: { transition: "fade", duration: 50, timingFunction: "linear", enterDelay: 0, exitDelay: 0 },
  play: async ({ canvas }) => {
    const shown = canvas.getByText(content);
    await expect(shown.style.transitionProperty).toBe("opacity");
    await expect(shown.style.transitionDuration).toBe("50ms");
    await expect(shown.style.transitionTimingFunction).toBe("linear");
  },
};

const leaving: Record<TransitionName, string> = {
  fade: " from ",
  "fade-up": "translateY(30px) from ",
  "fade-down": "translateY(-30px) from ",
  "fade-left": "translateX(30px) from ",
  "fade-right": "translateX(-30px) from ",
  scale: "scale(0) from center top",
  "scale-y": "scaleY(0) from center top",
  "scale-x": "scaleX(0) from left center",
  "skew-up": "translateY(-20px) skew(-10deg, -5deg) from center top",
  "skew-down": "translateY(20px) skew(-10deg, -5deg) from center bottom",
  "rotate-left": "translateY(20px) rotate(-5deg) from center bottom",
  "rotate-right": "translateY(20px) rotate(5deg) from center top",
  "slide-down": "translateY(-100%) from center top",
  "slide-up": "translateY(100%) from center bottom",
  "slide-left": "translateX(100%) from left center",
  "slide-right": "translateX(-100%) from right center",
  pop: "scale(0.9) translateY(10px) from center center",
  "pop-bottom-left": "scale(0.9) translateY(10px) from left bottom",
  "pop-bottom-right": "scale(0.9) translateY(10px) from right bottom",
  "pop-top-left": "scale(0.9) translateY(-10px) from left top",
  "pop-top-right": "scale(0.9) translateY(-10px) from right top",
};

function leavesAs(transition: TransitionName): Story {
  return {
    args: { transition, exitDuration: 60_000 },
    play: async ({ canvas }) => {
      await userEvent.click(canvas.getByRole("button", { name: "Toggle" }));
      const shown = canvas.getByText(content);
      await waitFor(() => expect(shown.style.opacity).toBe("0"));
      const origin = shown.style.transformOrigin.replace(/ 0px$/, "");
      await expect(`${shown.style.transform} from ${origin}`).toBe(leaving[transition]);
    },
  };
}

export const LeavesByFade: Story = leavesAs("fade");
export const LeavesByFadeUp: Story = leavesAs("fade-up");
export const LeavesByFadeDown: Story = leavesAs("fade-down");
export const LeavesByFadeLeft: Story = leavesAs("fade-left");
export const LeavesByFadeRight: Story = leavesAs("fade-right");
export const LeavesByScale: Story = leavesAs("scale");
export const LeavesByScaleY: Story = leavesAs("scale-y");
export const LeavesByScaleX: Story = leavesAs("scale-x");
export const LeavesBySkewUp: Story = leavesAs("skew-up");
export const LeavesBySkewDown: Story = leavesAs("skew-down");
export const LeavesByRotateLeft: Story = leavesAs("rotate-left");
export const LeavesByRotateRight: Story = leavesAs("rotate-right");
export const LeavesBySlideDown: Story = leavesAs("slide-down");
export const LeavesBySlideUp: Story = leavesAs("slide-up");
export const LeavesBySlideLeft: Story = leavesAs("slide-left");
export const LeavesBySlideRight: Story = leavesAs("slide-right");
export const LeavesByPop: Story = leavesAs("pop");
export const LeavesByPopBottomLeft: Story = leavesAs("pop-bottom-left");
export const LeavesByPopBottomRight: Story = leavesAs("pop-bottom-right");
export const LeavesByPopTopLeft: Story = leavesAs("pop-top-left");
export const LeavesByPopTopRight: Story = leavesAs("pop-top-right");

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
