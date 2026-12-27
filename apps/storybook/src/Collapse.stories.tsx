import { Button, Collapse } from "@osechi/core";
import { createSignal } from "solid-js";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn, userEvent, waitFor } from "storybook/test";
import { everyValueOf } from "#/every-value.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";

const content = "Shown while expanded";
const toggle = "Toggle";

const meta = {
  component: Collapse,
  argTypes: argTypesOf(Collapse),
  args: { expanded: true },
  render: (args) => {
    const [expanded, setExpanded] = createSignal(args.expanded);
    return (
      <div style={{ display: "flex", "flex-direction": "column", "align-items": "flex-start" }}>
        <Button onClick={() => setExpanded((shown) => !shown)}>{toggle}</Button>
        <Collapse {...args} expanded={expanded()}>
          <p>{content}</p>
        </Collapse>
      </div>
    );
  },
} satisfies ComponentMeta<typeof Collapse>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Expanded: Story = {
  args: { style: { margin: "4px" } },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(content)).toBeVisible();
  },
};

export const CollapsesAndExpandsCallingItsHandlersOnce: Story = {
  args: { transitionDuration: 50, onTransitionStart: fn(), onTransitionEnd: fn() },
  play: async ({ args, canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: toggle }));
    await waitFor(() => expect(args.onTransitionEnd).toHaveBeenCalledOnce());
    await expect(args.onTransitionStart).toHaveBeenCalledOnce();
    await waitFor(() => expect(canvas.getByText(content)).not.toBeVisible());
    await userEvent.click(canvas.getByRole("button", { name: toggle }));
    await waitFor(() => expect(args.onTransitionEnd).toHaveBeenCalledTimes(2));
    await expect(args.onTransitionStart).toHaveBeenCalledTimes(2);
    await waitFor(() => expect(canvas.getByText(content)).toBeVisible());
  },
};

export const AnimatesItsHeightOverItsDuration: Story = {
  args: {
    orientation: "vertical",
    animateOpacity: true,
    transitionDuration: 400,
    transitionTimingFunction: "linear",
  },
  play: async ({ canvas }) => {
    const root = canvas.getByText(content).parentElement;
    if (root === null) throw new Error("the content has no Collapse around it");
    const style = getComputedStyle(root);
    await expect(style.transitionProperty).toBe("height, opacity");
    await expect(style.transitionDuration).toBe("0.4s");
    await expect(style.transitionTimingFunction).toBe("linear");
  },
};

export const AnimatesItsWidthWhenHorizontal: Story = {
  args: { orientation: "horizontal", animateOpacity: false },
  play: async ({ canvas }) => {
    const root = canvas.getByText(content).parentElement;
    if (root === null) throw new Error("the content has no Collapse around it");
    await expect(getComputedStyle(root).transitionProperty).toBe("width");
  },
};

export const KeptHiddenWhileCollapsed: Story = {
  args: { expanded: false, keepMountedMode: "display-none" },
  play: async ({ canvas }) => {
    const shown = canvas.getByText(content);
    await expect(shown).not.toBeVisible();
    await expect(shown.parentElement?.style.display).toBe("none");
  },
};

export const RemovedOnceCollapsed: Story = {
  args: { keepMounted: false, transitionDuration: 50 },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: toggle }));
    await waitFor(() => expect(canvas.queryByText(content)).toBeNull());
    await userEvent.click(canvas.getByRole("button", { name: toggle }));
    await waitFor(() => expect(canvas.getByText(content)).toBeVisible());
  },
};

export const KeptInTheDocumentWhileCollapsed: Story = {
  args: { expanded: false, keepMounted: true, keepMountedMode: "activity" },
  play: async ({ canvas }) => {
    const root = canvas.getByText(content).parentElement;
    await expect(root).toHaveAttribute("hidden");
    await expect(root?.style.display).toBe("");
  },
};

export const EveryExpanded: Story = {
  ...everyValueOf(meta, "expanded"),
  play: everyValueOf(meta, "expanded").play,
};

export const EveryOrientation: Story = {
  ...everyValueOf(meta, "orientation"),
  play: everyValueOf(meta, "orientation").play,
};

export const EveryAnimateOpacity: Story = {
  ...everyValueOf(meta, "animateOpacity"),
  play: everyValueOf(meta, "animateOpacity").play,
};

const everyKeepMounted = everyValueOf(meta, "keepMounted", {
  args: { expanded: false },
});
export const EveryKeepMounted: Story = { ...everyKeepMounted, play: everyKeepMounted.play };

const everyKeepMountedMode = everyValueOf(meta, "keepMountedMode", {
  args: { expanded: false },
  alike: [
    {
      values: ["activity", "display-none"],
      because: {
        kind: "design",
        reason:
          "collapsed content is hidden to the eye in both; they differ in the attribute that hides it",
      },
    },
  ],
});
export const EveryKeepMountedMode: Story = {
  ...everyKeepMountedMode,
  play: everyKeepMountedMode.play,
};
