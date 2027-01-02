import { Button, Tour, type TourBeaconProps } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn, userEvent, waitFor } from "storybook/test";
import { configuratorOf } from "#/configurator-story.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { drawnUntil } from "#/popover-plays.ts";
import { drawnPart, onPage, partOf, shownPart } from "#/tour-plays.ts";

const meta = {
  component: Tour.Beacon,
  argTypes: argTypesOf(Tour.Beacon),
  args: { target: "#tour-beacon-save" },
  render: (args: TourBeaconProps) => (
    <div style={{ display: "flex", gap: "3rem", padding: "2rem" }}>
      <Button id="tour-beacon-save">Save</Button>
      <Button id="tour-beacon-share">Share</Button>
      <Tour.Root active stepsCount={1}>
        <Tour.Beacon {...args} />
      </Tour.Root>
    </div>
  ),
} satisfies ComponentMeta<typeof Tour.Beacon>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Pressed: Story = {
  args: { onClick: fn() },
  play: async ({ args }) => {
    await userEvent.click(await onPage().findByRole("button", { name: "Start tour" }));
    await expect(args.onClick).toHaveBeenCalledTimes(1);
  },
};

export const BesideAnotherTarget: Story = {
  args: { target: "#tour-beacon-share" },
  play: async () => {
    await waitFor(() => expect(partOf("beacon")).not.toBeNull());
  },
};

export const InAListThatScrolls: Story = {
  args: { target: "#tour-beacon-row" },
  render: (args) => (
    <div style={{ padding: "8rem 2rem 2rem" }}>
      <div
        data-testid="list"
        style={{ height: "10rem", width: "14rem", overflow: "auto", border: "1px solid" }}
      >
        <div style={{ display: "grid", gap: "1rem", padding: "1rem", "justify-items": "start" }}>
          <Button id="tour-beacon-row">First</Button>
          <Button>Second</Button>
          <Button>Third</Button>
          <Button>Fourth</Button>
          <Button>Fifth</Button>
        </div>
      </div>
      <Tour.Root active stepsCount={1}>
        <Tour.Beacon {...args} />
      </Tour.Root>
    </div>
  ),
  play: async ({ canvas }) => {
    const list = canvas.getByTestId("list");
    await expect(await shownPart("beacon")).toBeVisible();
    list.scrollTo({ top: list.scrollHeight, behavior: "instant" });
    await drawnUntil(
      () => getComputedStyle(drawnPart("beacon")).visibility === "hidden",
      "the beacon floats beside the list",
    );
  },
};
