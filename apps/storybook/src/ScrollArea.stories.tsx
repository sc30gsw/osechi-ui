import { Box, ScrollArea, TextInput } from "@osechi/core";
import { createMemo, createSignal, For } from "solid-js";
import { argTypesOf } from "virtual:story-controls";
import { expect, userEvent, waitFor } from "storybook/test";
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

const optionId = (index: number) => `story-release-${index}`;

export const SearchedWithTheKeyboard: Story = {
  render: (args) => {
    const [query, setQuery] = createSignal("");
    const [active, setActive] = createSignal(-1);
    let viewport: HTMLElement | undefined;
    const found = createMemo(() => releases.filter((release) => release.includes(query())));
    const moveTo = (index: number) => {
      if (index < 0 || index >= found().length) return;
      setActive(index);
      viewport?.querySelectorAll("[role=option]")[index]?.scrollIntoView({ block: "nearest" });
    };
    return (
      <>
        <TextInput
          label="Search releases"
          w={240}
          mb="xs"
          role="combobox"
          aria-expanded="true"
          aria-controls="story-releases"
          aria-activedescendant={active() < 0 ? undefined : optionId(active())}
          value={query()}
          onInput={(event) => {
            setQuery(event.currentTarget.value);
            setActive(-1);
          }}
          onKeyDown={(event) => {
            const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
            if (step === undefined) return;
            event.preventDefault();
            moveTo(active() + step);
          }}
        />
        <ScrollArea
          {...args}
          viewportRef={(element) => (viewport = element)}
          viewportProps={{ role: "listbox", id: "story-releases", "aria-label": "Releases" }}
        >
          <For each={found()}>
            {(release, index) => (
              <Box
                role="option"
                id={optionId(index())}
                aria-selected={index() === active() ? "true" : "false"}
                onMouseDown={(event) => event.preventDefault()}
                bg={index() === active() ? "surface-tertiary" : undefined}
              >
                {release}
              </Box>
            )}
          </For>
        </ScrollArea>
      </>
    );
  },
  play: async ({ canvas }) => {
    const list = canvas.getByRole("listbox", { name: "Releases" });
    const isInView = (option: HTMLElement) => {
      const own = option.getBoundingClientRect();
      const box = list.getBoundingClientRect();
      return own.top >= box.top - 1 && own.bottom <= box.bottom + 1;
    };
    const chosen = () => canvas.getByRole("option", { selected: true });
    await userEvent.click(canvas.getByRole("combobox", { name: "Search releases" }));
    await userEvent.keyboard("{ArrowDown>12/}");
    await waitFor(() => expect(chosen().textContent).toBe("Release 1.13.0"));
    await waitFor(() => expect(isInView(chosen())).toBe(true));
    await expect(list.scrollTop).toBeGreaterThan(0);
    await userEvent.keyboard("1.2{ArrowDown}");
    await waitFor(() => expect(chosen().textContent).toBe("Release 1.24.0"));
    await expect(canvas.getAllByRole("option")).toHaveLength(6);
  },
};
