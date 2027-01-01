import { Button, Tour, type TourProps } from "@osechi/core";
import { createSignal } from "solid-js";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn, userEvent, waitFor } from "storybook/test";
import { configuratorOf } from "#/configurator-story.tsx";
import { drawnUntil } from "#/popover-plays.ts";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import {
  drawnPart,
  isOnStep,
  isOver,
  onPage,
  opener,
  partOf,
  press,
  shownTooltip,
  started,
  tourPlays,
} from "#/tour-plays.ts";

const far = "Far below";

const meta = {
  component: Tour,
  argTypes: argTypesOf(Tour),
  args: { active: false },
  render: (args: TourProps) => {
    const [active, setActive] = createSignal(() => args.active ?? false);
    return (
      <div style={{ display: "flex", "flex-wrap": "wrap", gap: "1rem", padding: "2rem" }}>
        <Button onClick={() => setActive(true)}>{opener}</Button>
        <Button id="story-save">Save</Button>
        <Button id="story-share">Share</Button>
        <div style={{ height: "200vh", "align-content": "end" }}>
          <Button id="story-far">{far}</Button>
        </div>
        <Tour
          {...args}
          active={active()}
          onClose={() => {
            args.onClose?.();
            setActive(false);
          }}
        >
          <Tour.Step target="#story-save" title="Save">
            Keep your page here.
          </Tour.Step>
          <Tour.Step target="#story-share" title="Share">
            Send it to a friend.
          </Tour.Step>
          <Tour.Step target="#story-far" title="More">
            There is more below.
          </Tour.Step>
        </Tour>
      </div>
    );
  },
} satisfies ComponentMeta<typeof Tour>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Active: Story = {
  args: { active: true, mode: "guided" },
  play: async () => {
    const tooltip = await shownTooltip();
    await expect(tooltip).toHaveAccessibleName("Save");
    await expect(tooltip).toHaveAccessibleDescription("Keep your page here.");
    await waitFor(() => expect(tooltip).toHaveFocus());
  },
};

export const NotActive: Story = {
  args: { active: false },
  play: async () => {
    await expect(partOf("tooltip")).toBeNull();
  },
};

export const TellsEachStep: Story = {
  args: { onClose: fn(), onStepChange: fn(), onStepOpen: fn(), onStepClose: fn() },
  play: tourPlays.tellsEachStep,
};

export const MovedByTheArrowKeys: Story = {
  args: { withKeyboardNavigation: true },
  play: tourPlays.movedByTheArrowKeys,
};

export const NotMovedByTheArrowKeys: Story = {
  args: { withKeyboardNavigation: false },
  play: tourPlays.notMovedByTheArrowKeys,
};

export const EndedByEscape: Story = {
  args: { closeOnEscape: true },
  play: tourPlays.endedByEscape,
};

export const NotEndedByEscape: Story = {
  args: { closeOnEscape: false },
  play: tourPlays.notEndedByEscape,
};

export const EndedByAPressOnTheOverlay: Story = {
  args: { closeOnOverlayClick: true },
  play: tourPlays.endedByAPressOnTheOverlay,
};

export const NotEndedByAPressOnTheOverlay: Story = {
  args: { closeOnOverlayClick: false },
  play: tourPlays.notEndedByAPressOnTheOverlay,
};

export const WithAnOverlay: Story = {
  args: { withOverlay: true },
  play: tourPlays.coversThePage,
};

export const WithoutAnOverlay: Story = {
  args: { withOverlay: false },
  play: tourPlays.leavesThePageUncovered,
};

export const WithATargetToPress: Story = {
  args: { withOverlayInteraction: true },
  play: tourPlays.letsThePressThrough,
};

export const WithATargetToRead: Story = {
  args: { withOverlayInteraction: false },
  play: tourPlays.takesThePress,
};

export const WithACloseButton: Story = {
  args: { withCloseButton: true },
  play: tourPlays.endedByItsCloseButton,
};

export const WithoutACloseButton: Story = {
  args: { withCloseButton: false },
  play: tourPlays.hasNoCloseButton,
};

export const StartsAtTheSecondStep: Story = {
  args: { defaultStep: 1 },
  play: tourPlays.isOnTheSecondStep,
};

export const HeldByTheApp: Story = {
  args: { step: 1 },
  play: tourPlays.staysOnTheStepOfTheApp,
};

export const InAPortal: Story = {
  args: { withinPortal: true },
  play: tourPlays.isInAPortal,
};

export const InItsPlace: Story = {
  args: { withinPortal: false },
  play: tourPlays.isInItsPlace,
};

export const InAPortalOfItsOwn: Story = {
  args: { portalProps: { id: "tour-portal", reuseTargetNode: false } },
  play: tourPlays.isInThePortalGiven,
};

export const WithTextsOfItsOwn: Story = {
  args: {
    labels: { skip: "Not now", stepCounter: (step, of) => `Step ${step} / ${of}` },
  },
  play: tourPlays.saysTheTextsGiven,
};

export const WithAColour: Story = {
  args: { color: "rgb(120, 40, 160)" },
  play: tourPlays.takesTheColour,
};

export const WithAnOverlayColour: Story = {
  args: { overlayColor: "rgb(20 60 120 / 0.7)" },
  play: tourPlays.takesTheOverlayColour,
};

export const WithAShadow: Story = {
  args: { tooltipShadow: "0 0 12px rgb(0 0 0 / 0.6)" },
  play: tourPlays.takesTheShadow,
};

export const WithAZIndex: Story = {
  args: { zIndex: 50 },
  play: tourPlays.takesTheZIndex,
};

export const WithAWideSquareHole: Story = {
  args: { spotlightPadding: 24, spotlightRadius: 0 },
  play: tourPlays.hasAWideSquareHole,
};

export const WithATransition: Story = {
  args: {
    transitionProps: { transition: "slide-up", duration: 120, onEntered: fn(), onExited: fn() },
  },
  play: tourPlays.tellsItsTransition,
};

export const Beacons: Story = {
  args: { mode: "beacon" },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: opener }));
    const beacon = await onPage().findByRole("button", { name: "Start tour: Share" });
    await expect(partOf("tooltip")).toBeNull();
    await userEvent.click(beacon);
    await expect(await shownTooltip()).toHaveAccessibleName("Share");
  },
};

const isInTheWindow = (element: HTMLElement) => {
  const { top, bottom } = element.getBoundingClientRect();
  return top >= 0 && bottom <= window.innerHeight;
};

const startsAtTheTop = async () => {
  let stillFrames = 0;
  await drawnUntil(() => {
    stillFrames = window.scrollY === 0 ? stillFrames + 1 : 0;
    window.scrollTo({ top: 0, behavior: "instant" });
    return stillFrames === 3;
  }, "the page still scrolls");
};

export const BringsItsTargetIntoView: Story = {
  args: { defaultStep: 2, withScrollIntoView: true },
  beforeEach: startsAtTheTop,
  play: async ({ canvas }) => {
    await started(canvas);
    const target = canvas.getByRole("button", { name: far });
    await waitFor(() => expect(isInTheWindow(target)).toBe(true), { timeout: 4000 });
  },
};

export const LeavesThePageWhereItIs: Story = {
  args: { defaultStep: 2, withScrollIntoView: false },
  beforeEach: startsAtTheTop,
  play: async ({ canvas }) => {
    await started(canvas);
    await new Promise((resolve) => setTimeout(resolve, 400));
    await expect(isInTheWindow(canvas.getByRole("button", { name: far }))).toBe(false);
  },
};

export const ScrolledByTheApp: Story = {
  args: { scrollToHandler: fn() },
  play: async ({ args, canvas }) => {
    await started(canvas);
    await waitFor(() =>
      expect(args.scrollToHandler).toHaveBeenCalledWith(
        canvas.getByRole("button", { name: "Save" }),
      ),
    );
  },
};

export const Narrow: Story = {
  args: { maxWidth: 220, stepTransitionDuration: 0 },
  play: async ({ canvas }) => {
    const tooltip = await started(canvas);
    await waitFor(() => expect(tooltip.getBoundingClientRect().width).toBeCloseTo(220, 0));
    await press("Next");
    await isOnStep(2);
    await expect(drawnPart("tooltip").style.transitionProperty).not.toContain("left");
  },
};

export const WalkedThroughByTheKeyboard: Story = {
  play: async ({ canvas }) => {
    const tooltip = await started(canvas);
    await waitFor(() => expect(tooltip).toHaveFocus());
    await userEvent.tab();
    await userEvent.tab();
    await userEvent.tab();
    await expect(onPage().getByRole("button", { name: "Next" })).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    await isOnStep(2);
    await userEvent.keyboard("{Escape}");
    await isOver();
    await waitFor(() => expect(canvas.getByRole("button", { name: opener })).toHaveFocus());
  },
};
