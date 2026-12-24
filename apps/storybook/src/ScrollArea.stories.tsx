import { ScrollArea } from "@osechi/core";
import { For } from "solid-js";
import { argTypesOf } from "virtual:story-controls";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";
import { everyValueOf } from "#/every-value.tsx";
import * as shared from "#/scroll-area-plays.ts";

const releases = Array.from({ length: 24 }, (_, index) => `Release 1.${24 - index}.0`);

const meta = {
  component: ScrollArea,
  argTypes: argTypesOf(ScrollArea),
  args: { h: 160, w: 240, type: "always" },
  render: (args) => (
    <ScrollArea {...args} data-testid="scroll-area">
      <div style={{ width: "400px" }}>
        <For each={releases}>{(release) => <div>{release}</div>}</For>
      </div>
    </ScrollArea>
  ),
} satisfies ComponentMeta<typeof ScrollArea>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Hover: Story = { ...shared.hover, play: shared.hover.play };

export const Never: Story = { ...shared.never, play: shared.never.play };

export const ScrollbarSize: Story = { ...shared.scrollbarSize, play: shared.scrollbarSize.play };

export const OneAxis: Story = { ...shared.oneAxis, play: shared.oneAxis.play };

export const OffsetScrollbars: Story = {
  ...shared.offsetScrollbars,
  play: shared.offsetScrollbars.play,
};

export const ScrollFade: Story = { ...shared.scrollFade, play: shared.scrollFade.play };

export const TellsWhereItIs: Story = { ...shared.tellsWhereItIs, play: shared.tellsWhereItIs.play };

export const StartsAtAPosition: Story = {
  ...shared.startsAtAPosition,
  play: shared.startsAtAPosition.play,
};

export const ScrollbarOnTheLeft: Story = {
  ...shared.scrollbarOnTheLeft,
  play: shared.scrollbarOnTheLeft.play,
};

export const NamedViewport: Story = { ...shared.namedViewport, play: shared.namedViewport.play };

export const RightToLeft: Story = { ...shared.rightToLeft, play: shared.rightToLeft.play };

const everyType = everyValueOf(meta, "type", { alike: shared.overflowingAlike });

export const EveryType: Story = {
  ...everyType,
  play: async (context) => {
    await shared.scrollbarsSettled(context.canvasElement);
    await everyType.play?.(context);
  },
};

export const EveryVerticalScrollbarPosition: Story = {
  ...everyValueOf(meta, "verticalScrollbarPosition"),
  play: everyValueOf(meta, "verticalScrollbarPosition").play,
};
