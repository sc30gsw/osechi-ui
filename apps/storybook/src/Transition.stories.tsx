import { Button, Transition, type TransitionName } from "@osechi/core";
import { createSignal } from "solid-js";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn, userEvent, waitFor } from "storybook/test";
import { everyValueOf } from "#/every-value.tsx";
import { drawnIn } from "#/popover-plays.ts";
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
    await drawnIn(await canvas.findByText(content));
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
    tags: ["play-fn"],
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

export const LeavesByFade: Story = { ...leavesAs("fade"), play: leavesAs("fade").play };
export const LeavesByFadeUp: Story = { ...leavesAs("fade-up"), play: leavesAs("fade-up").play };
export const LeavesByFadeDown: Story = {
  ...leavesAs("fade-down"),
  play: leavesAs("fade-down").play,
};
export const LeavesByFadeLeft: Story = {
  ...leavesAs("fade-left"),
  play: leavesAs("fade-left").play,
};
export const LeavesByFadeRight: Story = {
  ...leavesAs("fade-right"),
  play: leavesAs("fade-right").play,
};
export const LeavesByScale: Story = { ...leavesAs("scale"), play: leavesAs("scale").play };
export const LeavesByScaleY: Story = { ...leavesAs("scale-y"), play: leavesAs("scale-y").play };
export const LeavesByScaleX: Story = { ...leavesAs("scale-x"), play: leavesAs("scale-x").play };
export const LeavesBySkewUp: Story = { ...leavesAs("skew-up"), play: leavesAs("skew-up").play };
export const LeavesBySkewDown: Story = {
  ...leavesAs("skew-down"),
  play: leavesAs("skew-down").play,
};
export const LeavesByRotateLeft: Story = {
  ...leavesAs("rotate-left"),
  play: leavesAs("rotate-left").play,
};
export const LeavesByRotateRight: Story = {
  ...leavesAs("rotate-right"),
  play: leavesAs("rotate-right").play,
};
export const LeavesBySlideDown: Story = {
  ...leavesAs("slide-down"),
  play: leavesAs("slide-down").play,
};
export const LeavesBySlideUp: Story = { ...leavesAs("slide-up"), play: leavesAs("slide-up").play };
export const LeavesBySlideLeft: Story = {
  ...leavesAs("slide-left"),
  play: leavesAs("slide-left").play,
};
export const LeavesBySlideRight: Story = {
  ...leavesAs("slide-right"),
  play: leavesAs("slide-right").play,
};
export const LeavesByPop: Story = { ...leavesAs("pop"), play: leavesAs("pop").play };
export const LeavesByPopBottomLeft: Story = {
  ...leavesAs("pop-bottom-left"),
  play: leavesAs("pop-bottom-left").play,
};
export const LeavesByPopBottomRight: Story = {
  ...leavesAs("pop-bottom-right"),
  play: leavesAs("pop-bottom-right").play,
};
export const LeavesByPopTopLeft: Story = {
  ...leavesAs("pop-top-left"),
  play: leavesAs("pop-top-left").play,
};
export const LeavesByPopTopRight: Story = {
  ...leavesAs("pop-top-right"),
  play: leavesAs("pop-top-right").play,
};

export const EveryMounted: Story = {
  ...everyValueOf(meta, "mounted"),
  play: everyValueOf(meta, "mounted").play,
};

const everyKeepMounted = everyValueOf(meta, "keepMounted", {
  args: { mounted: false },
});
export const EveryKeepMounted: Story = { ...everyKeepMounted, play: everyKeepMounted.play };

const everyTransition = everyValueOf(meta, "transition", {
  alike: [
    { values: ["fade-up", "fade-down", "fade-left", "fade-right"], because: restsAlike },
    { values: ["scale", "scale-y", "skew-up", "rotate-right", "slide-down"], because: restsAlike },
    { values: ["skew-down", "rotate-left", "slide-up"], because: restsAlike },
    { values: ["scale-x", "slide-left"], because: restsAlike },
  ],
});
export const EveryTransition: Story = { ...everyTransition, play: everyTransition.play };
