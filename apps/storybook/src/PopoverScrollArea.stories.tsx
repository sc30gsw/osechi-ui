import { Button, Popover, type PopoverScrollAreaProps } from "@osechi/core";
import { For, omit } from "solid-js";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn, screen, userEvent, waitFor } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";
import { drawnIn } from "#/popover-plays.ts";
import * as shared from "#/scroll-area-plays.ts";
import * as values from "#/scroll-area-values.tsx";

const releases = Array.from({ length: 24 }, (_, index) => `Release 1.${24 - index}.0`);

const InADropdown = (props: PopoverScrollAreaProps) => (
  <div style={{ "padding-bottom": "16rem" }}>
    <Popover defaultOpened withinPortal={false} position="bottom-start">
      <Popover.Target>
        <Button>Show releases</Button>
      </Popover.Target>
      <Popover.Dropdown data-testid="dropdown">
        <Popover.ScrollArea {...props} data-testid="scroll-area">
          {props.children}
        </Popover.ScrollArea>
      </Popover.Dropdown>
    </Popover>
  </div>
);

const meta = {
  component: Popover.ScrollArea,
  argTypes: argTypesOf(Popover.ScrollArea),
  args: { mah: 160, w: 240, type: "always" },
  render: (args) => (
    <InADropdown {...args}>
      <div style={{ width: "400px" }}>
        <For each={releases}>{(release) => <div>{release}</div>}</For>
      </div>
    </InADropdown>
  ),
} satisfies ComponentMeta<typeof Popover.ScrollArea>;

export default meta;

type Story = ComponentStory<typeof meta>;

type Canvas = Parameters<NonNullable<Story["play"]>>[0]["canvas"];

async function insetsIn(canvas: Canvas) {
  const dropdown = canvas.getByTestId("dropdown");
  await drawnIn(dropdown);
  const area = canvas.getByTestId("scroll-area");
  await waitFor(() => expect(shared.viewportOf(area).tabIndex).toBe(0));
  const { right } = dropdown.getBoundingClientRect();
  const content = area.querySelector(".osechi-ScrollArea-content > *");
  if (content === null) throw new Error("The area has no content.");
  return {
    area: Math.round(right - area.getBoundingClientRect().right),
    content: Math.round(right - content.getBoundingClientRect().right),
  };
}

const narrow: Pick<Story, "render"> = {
  render: (args) => (
    <InADropdown {...args}>
      <For each={releases}>{(release) => <div>{release}</div>}</For>
    </InADropdown>
  ),
};

export const Configurator: Story = {
  ...configuratorOf(meta),
  play: async () => {
    const dropdown = await screen.findByRole("dialog", { name: "Show releases" });
    await waitFor(() => expect(shared.viewportOf(dropdown).tabIndex).toBe(0));
  },
};

export const AtTheEdgeOfTheDropdown: Story = {
  ...narrow,
  args: { type: "scroll", w: undefined },
  play: async ({ canvas }) => {
    await expect(await insetsIn(canvas)).toEqual({ area: 0, content: 16 });
  },
};

export const ClearOfAWideScrollbar: Story = {
  ...narrow,
  args: { offsetScrollbars: true, scrollbarSize: 20 },
  play: async ({ canvas }) => {
    await expect(await insetsIn(canvas)).toEqual({ area: 0, content: 20 });
  },
};

export const UnderAWideScrollbar: Story = {
  ...narrow,
  args: { offsetScrollbars: false, scrollbarSize: 20 },
  play: async ({ canvas }) => {
    await expect(await insetsIn(canvas)).toEqual({ area: 0, content: 16 });
  },
};

export const TellsThatItOverflows: Story = {
  args: { onOverflowChange: fn() },
  play: async ({ args }) => {
    await waitFor(() => expect(args.onOverflowChange).toHaveBeenLastCalledWith(true));
  },
};

export const ScrollsByTheKeyboard: Story = {
  play: async ({ canvas }) => {
    const { area } = await insetsIn(canvas);
    await expect(area).toBe(0);
    const viewport = shared.viewportOf(canvas.getByTestId("scroll-area"));
    canvas.getByRole("button", { name: "Show releases" }).focus();
    await userEvent.tab();
    await expect(viewport).toHaveFocus();
  },
};

export const Hover: Story = { ...shared.hover, play: shared.hover.play };

export const ScrollbarSize: Story = { ...shared.scrollbarSize, play: shared.scrollbarSize.play };

export const ScrollFade: Story = { ...shared.scrollFade, play: shared.scrollFade.play };

export const TellsWhereItIs: Story = { ...shared.tellsWhereItIs, play: shared.tellsWhereItIs.play };

export const StartsAtAPosition: Story = {
  ...shared.startsAtAPosition,
  play: shared.startsAtAPosition.play,
};

export const NamedViewport: Story = { ...shared.namedViewport, play: shared.namedViewport.play };

export const RightToLeft: Story = { ...shared.rightToLeft, play: shared.rightToLeft.play };

const Area = (props: shared.AreaProps) => (
  <Popover.ScrollArea {...omit(props, "offsetScrollbars")} />
);

const everyType = values.everyType(Area);

export const EveryType: Story = { ...everyType, play: everyType.play };

const everyScrollbars = values.everyScrollbars(Area);

export const EveryScrollbars: Story = { ...everyScrollbars, play: everyScrollbars.play };

const everyScrollFade = values.everyScrollFade(Area);

export const EveryScrollFade: Story = { ...everyScrollFade, play: everyScrollFade.play };

const everyVerticalScrollbarPosition = values.everyVerticalScrollbarPosition(Area);

export const EveryVerticalScrollbarPosition: Story = {
  ...everyVerticalScrollbarPosition,
  play: everyVerticalScrollbarPosition.play,
};
