import { Button, ScrollAreaAutosize, type ScrollAreaAutosizeProps } from "@osechi/core";
import { createSignal, For } from "solid-js";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn, userEvent, waitFor } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";
import * as shared from "#/scroll-area-plays.ts";
import * as values from "#/scroll-area-values.tsx";

const releases = Array.from({ length: 24 }, (_, index) => `Release 1.${24 - index}.0`);

function Growing(props: ScrollAreaAutosizeProps) {
  const [messages, setMessages] = createSignal(2);
  return (
    <>
      <Button onClick={() => setMessages((count) => count + 12)}>Add messages</Button>
      <Button onClick={() => setMessages(2)}>Clear</Button>
      <ScrollAreaAutosize {...props} data-testid="scroll-area">
        <For each={Array.from({ length: messages() }, (_, index) => `Message ${index + 1}`)}>
          {(message) => <div>{message}</div>}
        </For>
      </ScrollAreaAutosize>
    </>
  );
}

const meta = {
  component: ScrollAreaAutosize,
  argTypes: argTypesOf(ScrollAreaAutosize),
  args: { mah: 160, w: 240, type: "always" },
  render: (args) => (
    <ScrollAreaAutosize {...args} data-testid="scroll-area">
      <div style={{ width: "400px" }}>
        <For each={releases}>{(release) => <div>{release}</div>}</For>
      </div>
    </ScrollAreaAutosize>
  ),
} satisfies ComponentMeta<typeof ScrollAreaAutosize>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = {
  ...configuratorOf(meta),
  play: shared.previewTakesTheKeyboard,
};

export const GrowsThenScrolls: Story = {
  args: { onOverflowChange: fn(), type: "auto" },
  render: (args) => <Growing {...args} />,
  play: async ({ args, canvas }) => {
    const area = canvas.getByTestId("scroll-area");
    await expect(area.offsetHeight).toBeLessThan(160);
    await expect(args.onOverflowChange).not.toHaveBeenCalled();
    await userEvent.click(canvas.getByRole("button", { name: "Add messages" }));
    await waitFor(() => expect(args.onOverflowChange).toHaveBeenLastCalledWith(true));
    await expect(area.offsetHeight).toBe(160);
    await userEvent.click(canvas.getByRole("button", { name: "Clear" }));
    await waitFor(() => expect(args.onOverflowChange).toHaveBeenLastCalledWith(false));
    await expect(area.offsetHeight).toBeLessThan(160);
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

const everyType = values.everyType(ScrollAreaAutosize);

export const EveryType: Story = { ...everyType, play: everyType.play };

const everyScrollbars = values.everyScrollbars(ScrollAreaAutosize);

export const EveryScrollbars: Story = { ...everyScrollbars, play: everyScrollbars.play };

const everyOffsetScrollbars = values.everyOffsetScrollbars(ScrollAreaAutosize);

export const EveryOffsetScrollbars: Story = {
  ...everyOffsetScrollbars,
  play: everyOffsetScrollbars.play,
};

const everyScrollFade = values.everyScrollFade(ScrollAreaAutosize);

export const EveryScrollFade: Story = { ...everyScrollFade, play: everyScrollFade.play };

const everyVerticalScrollbarPosition = values.everyVerticalScrollbarPosition(ScrollAreaAutosize);

export const EveryVerticalScrollbarPosition: Story = {
  ...everyVerticalScrollbarPosition,
  play: everyVerticalScrollbarPosition.play,
};
