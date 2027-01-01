import { Button, Tour, type TourPosition, type TourStepProps } from "@osechi/core";
import { createSignal } from "solid-js";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn, userEvent, waitFor } from "storybook/test";
import { configuratorOf } from "#/configurator-story.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import {
  drawnPart,
  inTheMiddle,
  isOver,
  isPlacedAt,
  narrow,
  onPage,
  opener,
  partOf,
  started,
  tourPlays,
} from "#/tour-plays.ts";

const meta = {
  component: Tour.Step,
  argTypes: argTypesOf(Tour.Step),
  args: { title: "Save", target: "#tour-step-save" },
  render: (args: TourStepProps) => {
    const [active, setActive] = createSignal(false);
    return (
      <div style={{ display: "flex", gap: "1rem", padding: "2rem" }}>
        <Button onClick={() => setActive(true)}>{opener}</Button>
        <Button id="tour-step-save">Save</Button>
        <Tour active={active()} onClose={() => setActive(false)}>
          <Tour.Step {...args}>{args.children ?? "Keep your page here."}</Tour.Step>
        </Tour>
      </div>
    );
  },
} satisfies ComponentMeta<typeof Tour.Step>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const OnTheRight: Story = {
  args: { position: "right-start", children: "It is the second button." },
  play: async ({ canvas }) => {
    const tooltip = await started(canvas);
    await expect(tooltip).toHaveAccessibleDescription("It is the second button.");
  },
};

export const WithoutATarget: Story = {
  args: { target: null },
  play: async ({ canvas }) => {
    await expect(await started(canvas)).toHaveAttribute("data-centered");
  },
};

export const TellsWhenItOpensAndCloses: Story = {
  args: { onStepOpen: fn(), onStepClose: fn() },
  play: async ({ args, canvas }) => {
    await started(canvas);
    await expect(args.onStepOpen).toHaveBeenCalledTimes(1);
    await expect(args.onStepClose).not.toHaveBeenCalled();
    await userEvent.keyboard("{Escape}");
    await isOver();
    await expect(args.onStepClose).toHaveBeenCalledTimes(1);
  },
};

export const WithAnOverlay: Story = {
  args: { withOverlay: true },
  play: tourPlays.coversThePage,
};

export const WithoutAnOverlay: Story = {
  args: { withOverlay: false },
  play: tourPlays.leavesThePageUncovered,
};

export const WithAWideSquareHole: Story = {
  args: { spotlightPadding: 24, spotlightRadius: 0 },
  play: tourPlays.hasAWideSquareHole,
};

const inBeaconMode: Story["render"] = (args) => (
  <div style={{ padding: "2rem" }}>
    <Button id="tour-step-save">Save</Button>
    <Tour active mode="beacon">
      <Tour.Step {...args} />
    </Tour>
  </div>
);

export const WithABeacon: Story = {
  args: { withBeacon: true },
  render: inBeaconMode,
  play: async () => {
    await expect(await onPage().findByRole("button", { name: "Start tour: Save" })).toBeVisible();
  },
};

export const WithoutABeacon: Story = {
  args: { withBeacon: false },
  render: inBeaconMode,
  play: async () => {
    await waitFor(() => expect(drawnPart("root")).toBeInTheDocument());
    await expect(partOf("beacon")).toBeNull();
  },
};

const withRoomAround: Story["render"] = (args) => {
  const [active, setActive] = createSignal(false);
  return (
    <div style={inTheMiddle}>
      <Button onClick={() => setActive(true)}>{opener}</Button>
      <Button id="tour-step-save">Save</Button>
      <Tour active={active()} maxWidth={narrow} onClose={() => setActive(false)}>
        <Tour.Step {...args} />
      </Tour>
    </div>
  );
};

function placedAt(position: TourPosition): Story {
  return {
    tags: ["play-fn"],
    args: { position },
    render: withRoomAround,
    play: isPlacedAt(position),
  };
}

export const AtTop: Story = { ...placedAt("top"), play: placedAt("top").play };
export const AtTopStart: Story = { ...placedAt("top-start"), play: placedAt("top-start").play };
export const AtTopEnd: Story = { ...placedAt("top-end"), play: placedAt("top-end").play };
export const AtRight: Story = { ...placedAt("right"), play: placedAt("right").play };
export const AtRightStart: Story = {
  ...placedAt("right-start"),
  play: placedAt("right-start").play,
};
export const AtRightEnd: Story = { ...placedAt("right-end"), play: placedAt("right-end").play };
export const AtBottom: Story = { ...placedAt("bottom"), play: placedAt("bottom").play };
export const AtBottomStart: Story = {
  ...placedAt("bottom-start"),
  play: placedAt("bottom-start").play,
};
export const AtBottomEnd: Story = { ...placedAt("bottom-end"), play: placedAt("bottom-end").play };
export const AtLeft: Story = { ...placedAt("left"), play: placedAt("left").play };
export const AtLeftStart: Story = { ...placedAt("left-start"), play: placedAt("left-start").play };
export const AtLeftEnd: Story = { ...placedAt("left-end"), play: placedAt("left-end").play };
export const AtTheCenter: Story = { ...placedAt("center"), play: placedAt("center").play };
