import { Button, Tour, type TourStepProps } from "@osechi/core";
import { createSignal } from "solid-js";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn, userEvent, waitFor } from "storybook/test";
import { configuratorOf } from "#/configurator-story.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { drawnPart, isOver, onPage, opener, partOf, started, tourPlays } from "#/tour-plays.ts";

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

export const OverItsTarget: Story = {
  args: { position: "center" },
  play: async ({ canvas }) => {
    await expect(await started(canvas)).toHaveAccessibleName("Save");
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
