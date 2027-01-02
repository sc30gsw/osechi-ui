import { Tour } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn } from "storybook/test";
import { configuratorOf } from "#/configurator-story.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { isOnStep, partOf, shownTooltip, started, tourPlays } from "#/tour-plays.ts";
import { TourScene } from "#/tour-scene.tsx";

const meta = {
  component: Tour.Root,
  argTypes: argTypesOf(Tour.Root),
  args: { active: false, stepsCount: 3 },
  render: (args) => <TourScene root={args} />,
} satisfies ComponentMeta<typeof Tour.Root>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Active: Story = {
  args: { active: true },
  play: async () => {
    await expect(await shownTooltip()).toHaveAccessibleName("Save");
  },
};

export const NotActive: Story = {
  args: { active: false },
  play: async ({ canvas }) => {
    await expect(partOf("root")).toBeNull();
    await started(canvas);
  },
};

export const OfFiveSteps: Story = {
  args: { stepsCount: 5 },
  play: async ({ canvas }) => {
    await started(canvas);
    await isOnStep(1, 5);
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
  render: (args) => <TourScene keepsItsRoot root={args} />,
  play: tourPlays.tellsItsTransition,
};
