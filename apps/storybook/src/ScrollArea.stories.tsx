import { ScrollArea } from "@osechi/core";
import { For } from "solid-js";
import { argTypesOf } from "virtual:story-controls";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";
import * as shared from "#/scroll-area-plays.ts";
import * as values from "#/scroll-area-values.tsx";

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

export const Configurator: Story = {
  ...configuratorOf(meta),
  play: shared.previewTakesTheKeyboard,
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

const everyType = values.everyType(ScrollArea);

export const EveryType: Story = { ...everyType, play: everyType.play };

const everyScrollbars = values.everyScrollbars(ScrollArea);

export const EveryScrollbars: Story = { ...everyScrollbars, play: everyScrollbars.play };

const everyOffsetScrollbars = values.everyOffsetScrollbars(ScrollArea);

export const EveryOffsetScrollbars: Story = {
  ...everyOffsetScrollbars,
  play: everyOffsetScrollbars.play,
};

const everyScrollFade = values.everyScrollFade(ScrollArea);

export const EveryScrollFade: Story = { ...everyScrollFade, play: everyScrollFade.play };

const everyVerticalScrollbarPosition = values.everyVerticalScrollbarPosition(ScrollArea);

export const EveryVerticalScrollbarPosition: Story = {
  ...everyVerticalScrollbarPosition,
  play: everyVerticalScrollbarPosition.play,
};
