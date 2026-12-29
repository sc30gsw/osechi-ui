import { Tabs } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { createMemo, createSignal, Loading, onFlush } from "solid-js";
import { expect, fn, userEvent } from "storybook/test";
import { everyValueOf } from "#/every-value.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";

const meta = {
  component: Tabs,
  argTypes: argTypesOf(Tabs),
  args: { defaultValue: "inbox" },
  render: (args) => (
    <Tabs {...args}>
      <Tabs.List aria-label="Mail">
        <Tabs.Tab value="inbox">Inbox</Tabs.Tab>
        <Tabs.Tab value="drafts">Drafts</Tabs.Tab>
        <Tabs.Tab value="sent" disabled>
          Sent
        </Tabs.Tab>
      </Tabs.List>
      <Tabs.Panel value="inbox">Inbox panel</Tabs.Panel>
      <Tabs.Panel value="drafts">Drafts panel</Tabs.Panel>
      <Tabs.Panel value="sent">Sent panel</Tabs.Panel>
    </Tabs>
  ),
} satisfies ComponentMeta<typeof Tabs>;

export default meta;

type Story = ComponentStory<typeof meta>;

type Canvas = Parameters<NonNullable<Story["play"]>>[0]["canvas"];

function tab(canvas: Canvas, name: string): HTMLElement {
  return canvas.getByRole("tab", { name });
}

async function pressFrom(canvas: Canvas, name: string, key?: string): Promise<void> {
  await userEvent.click(tab(canvas, name));
  if (key !== undefined) await userEvent.keyboard(key);
}

async function selectedIs(canvas: Canvas, name: string, selected = true): Promise<void> {
  await expect(tab(canvas, name)).toHaveAttribute("aria-selected", String(selected));
}

function listCarries(attribute: string, value?: string): Story["play"] {
  return async ({ canvas }) => {
    await (value === undefined
      ? expect(canvas.getByRole("tablist")).toHaveAttribute(attribute)
      : expect(canvas.getByRole("tablist")).toHaveAttribute(attribute, value));
  };
}

function draftsPanelDisplay(display: string): Story["play"] {
  return async ({ canvas }) => {
    await expect(canvas.getByText("Drafts panel").style.display).toBe(display);
  };
}

const lightColour = "oklch(0.92 0.1 95)";
const darkColour = "oklch(0.4 0.12 260)";
const white = "rgb(255, 255, 255)";

function pillText(canvas: Canvas): string {
  return getComputedStyle(tab(canvas, "Inbox")).color;
}

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {};

export const ArrowKeysMoveTheSelection: Story = {
  args: { activateTabWithKeyboard: true },
  play: async ({ canvas }) => {
    await pressFrom(canvas, "Inbox", "{ArrowRight}");
    await selectedIs(canvas, "Drafts");
    await expect(canvas.getByRole("tabpanel")).toHaveTextContent("Drafts panel");
  },
};

export const Vertical: Story = {
  args: { orientation: "vertical" },
  play: async ({ canvas }) => {
    await pressFrom(canvas, "Inbox", "{ArrowDown}");
    await selectedIs(canvas, "Drafts");
    await expect(canvas.getByRole("tablist")).toHaveAttribute("aria-orientation", "vertical");
  },
};

export const Horizontal: Story = {
  args: { orientation: "horizontal" },
  play: async ({ canvas }) => {
    await pressFrom(canvas, "Inbox", "{ArrowRight}");
    await selectedIs(canvas, "Drafts");
    await userEvent.keyboard("{ArrowDown}");
    await selectedIs(canvas, "Drafts");
  },
};

export const EveryOrientation: Story = {
  ...everyValueOf(meta, "orientation"),
  play: everyValueOf(meta, "orientation").play,
};

export const ControlledByItsValue: Story = {
  args: { value: "drafts", onChange: fn((_value, details) => details.cancel()) },
  play: async ({ args, canvas }) => {
    await pressFrom(canvas, "Inbox");
    await expect(args.onChange).toHaveBeenCalledWith("inbox", expect.anything());
    await selectedIs(canvas, "Drafts");
  },
};

export const WrapsToTheFirstTab: Story = {
  args: { loop: true },
  play: async ({ canvas }) => {
    await pressFrom(canvas, "Drafts", "{ArrowRight}");
    await expect(tab(canvas, "Inbox")).toHaveFocus();
  },
};

export const StopsAtTheLastTabWithoutLoop: Story = {
  args: { loop: false },
  play: async ({ canvas }) => {
    await pressFrom(canvas, "Drafts", "{ArrowRight}");
    await expect(tab(canvas, "Drafts")).toHaveFocus();
  },
};

export const SelectsOnlyOnEnterWithoutActivation: Story = {
  args: { activateTabWithKeyboard: false },
  play: async ({ canvas }) => {
    await pressFrom(canvas, "Inbox", "{ArrowRight}");
    await expect(tab(canvas, "Drafts")).toHaveFocus();
    await selectedIs(canvas, "Inbox");
    await userEvent.keyboard("{Enter}");
    await selectedIs(canvas, "Drafts");
  },
};

export const DeselectedByAPressOnTheSelectedTab: Story = {
  args: { allowTabDeactivation: true },
  play: async ({ canvas }) => {
    await pressFrom(canvas, "Inbox");
    await selectedIs(canvas, "Inbox", false);
  },
};

export const KeepsHiddenPanelsMounted: Story = {
  args: { keepMounted: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Drafts panel")).not.toBeVisible();
  },
};

export const UnmountsHiddenPanels: Story = {
  args: { keepMounted: false },
  play: async ({ canvas }) => {
    await expect(canvas.queryByText("Drafts panel")).toBeNull();
  },
};

export const KeepsTheSelectedTabOnAPress: Story = {
  args: { allowTabDeactivation: false },
  play: async ({ canvas }) => {
    await pressFrom(canvas, "Inbox");
    await selectedIs(canvas, "Inbox");
  },
};

export const DefaultVariant: Story = {
  args: { variant: "default" },
  play: listCarries("data-variant", "default"),
};

export const OutlineVariant: Story = {
  args: { variant: "outline" },
  play: listCarries("data-variant", "outline"),
};

export const PillsVariant: Story = {
  args: { variant: "pills" },
  play: listCarries("data-variant", "pills"),
};

export const InsetVariant: Story = {
  args: { variant: "inset" },
  play: listCarries("data-variant", "inset"),
};

export const PillCompactVariant: Story = {
  args: { variant: "pill-compact" },
  play: listCarries("data-variant", "pill-compact"),
};

export const ContainedVariant: Story = {
  args: { variant: "contained" },
  play: listCarries("data-variant", "contained"),
};

export const EnclosedVariant: Story = {
  args: { variant: "enclosed" },
  play: async ({ canvas }) => {
    const list = canvas.getByRole("tablist").getBoundingClientRect();
    const panel = canvas.getByRole("tabpanel").getBoundingClientRect();
    await expect(list.bottom - panel.top).toBeCloseTo(1, 0);
  },
};

export const PlacedLeft: Story = {
  args: { orientation: "vertical", placement: "left" },
  play: listCarries("data-placement", "left"),
};

export const PlacedRight: Story = {
  args: { orientation: "vertical", placement: "right" },
  play: listCarries("data-placement", "right"),
};

export const Inverted: Story = {
  args: { inverted: true },
  play: listCarries("data-inverted"),
};

export const NotInverted: Story = {
  args: { inverted: false },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("tablist")).not.toHaveAttribute("data-inverted");
  },
};

export const ContrastingTextOnAPill: Story = {
  args: { variant: "pills", color: lightColour, autoContrast: true },
  play: async ({ canvas }) => {
    await expect(pillText(canvas)).not.toBe(white);
  },
};

export const WhiteTextOnAPill: Story = {
  args: { variant: "pills", color: darkColour, autoContrast: false },
  play: async ({ canvas }) => {
    await expect(pillText(canvas)).toBe(white);
  },
};

export const RoundedOutline: Story = {
  args: { variant: "outline", radius: "xl" },
};

export const HiddenPanelsKeptInActivity: Story = {
  args: { keepMounted: true, keepMountedMode: "activity" },
  play: draftsPanelDisplay(""),
};

export const HiddenPanelsKeptByDisplayNone: Story = {
  args: { keepMounted: true, keepMountedMode: "display-none" },
  play: draftsPanelDisplay("none"),
};

const answersAfter = 2500;

function createAnswer() {
  const [asked, setAsked] = createSignal<string>();
  const answer = createMemo(() => {
    const folder = asked();
    if (folder === undefined) return "Nothing asked yet";
    return new Promise<string>((resolve) => {
      setTimeout(resolve, answersAfter, `The server answered for ${folder}`);
    });
  });
  const Answer = () => (
    <Loading fallback="Asking the server">
      <output>{answer()}</output>
    </Loading>
  );
  return { ask: (folder: string | null) => void setAsked(folder ?? undefined), Answer };
}

export const AsksTheServerOnChange: Story = {
  render: (args) => {
    const { ask, Answer } = createAnswer();
    return (
      <>
        {meta.render({ ...args, onChange: ask })}
        <Answer />
      </>
    );
  },
};

export const AsksTheServerOnChangeWhileTheAppHoldsTheTab: Story = {
  args: { defaultValue: undefined },
  render: (args) => {
    const { ask, Answer } = createAnswer();
    const [folder, setFolder] = createSignal<string | null>("inbox");
    return (
      <>
        {meta.render({
          ...args,
          value: folder(),
          onChange: (next) => {
            setFolder(next);
            onFlush(() => ask(next));
          },
        })}
        <Answer />
      </>
    );
  },
  play: async ({ canvas }) => {
    await pressFrom(canvas, "Drafts");
    await selectedIs(canvas, "Drafts");
    await expect(canvas.getByRole("status")).toHaveTextContent("Nothing asked yet");
  },
};
