import { ActionBar, type ActionBarProps, Button } from "@osechi/core";
import { createSignal, merge } from "solid-js";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn, screen, userEvent, waitFor } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";
import { calledIn, drawnUntil } from "#/popover-plays.ts";

const actions = (count: number) => (
  <>
    <span>{count} selected</span>
    <ActionBar.Divider />
    <Button>Delete</Button>
    <ActionBar.CloseButton aria-label="Clear selection" />
  </>
);

/** The box has `contain: paint`, so a bar rendered in place keeps to the bottom of the box. Without such a box, or in a portal, it keeps to the bottom of the window. */
const meta = {
  component: ActionBar,
  argTypes: argTypesOf(ActionBar),
  args: {
    opened: true,
    withinPortal: false,
    "aria-label": "Selected rows",
    onClose: fn(),
    children: undefined,
  },
  render: (args: ActionBarProps) => (
    <div
      data-testid="window"
      style={{ contain: "paint", height: "10rem", padding: "1rem", border: "1px solid" }}
    >
      Your orders
      <ActionBar {...args}>{args.children ?? actions(3)}</ActionBar>
    </div>
  ),
} satisfies ComponentMeta<typeof ActionBar>;

export default meta;

type Story = ComponentStory<typeof meta>;

const bar = () => screen.getByRole("group", { name: "Selected rows" });

const atRest = () =>
  drawnUntil(
    () =>
      screen
        .queryAllByRole("group", { name: "Selected rows" })
        .some((shown) => /none|1, 0, 0, 1/.test(getComputedStyle(shown).transform)),
    "the bar is not at rest",
  );

async function gaps() {
  await atRest();
  const around = screen.getByTestId("window");
  const box = around.getBoundingClientRect();
  const root = bar().getBoundingClientRect();
  return {
    left: Math.round(root.left - box.left - around.clientLeft),
    right: Math.round(box.right - root.right - around.clientLeft),
    bottom: Math.round(box.bottom - root.bottom - around.clientTop),
  };
}

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: async () => {
    const { left, right, bottom } = await gaps();
    await expect(bottom).toBe(30);
    await expect(Math.abs(left - right)).toBeLessThanOrEqual(1);
  },
};

export const Closed: Story = {
  args: { opened: false, keepMounted: false },
  play: async () => {
    await expect(document.querySelector(".osechi-ActionBar-root")).toBeNull();
  },
};

export const ClosedByItsCloseButton: Story = {
  play: async ({ args }) => {
    await userEvent.click(screen.getByRole("button", { name: "Clear selection" }));
    await expect(args.onClose).toHaveBeenCalledOnce();
  },
};

export const ClosesOnEscape: Story = {
  args: { closeOnEscape: true },
  play: async ({ args }) => {
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(args.onClose).toHaveBeenCalledOnce());
  },
};

export const StaysOpenOnEscape: Story = {
  args: { closeOnEscape: false },
  play: async ({ args }) => {
    await userEvent.keyboard("{Escape}");
    await new Promise((resolve) => setTimeout(resolve));
    await expect(args.onClose).not.toHaveBeenCalled();
  },
};

export const ComesInWithTheFirstChoice: Story = {
  render: (args) => {
    const [count, setCount] = createSignal(0);
    return (
      <div style={{ contain: "paint", height: "10rem", padding: "1rem", border: "1px solid" }}>
        <Button onClick={() => setCount((before) => before + 1)}>Choose one more</Button>
        <ActionBar
          {...args}
          opened={count() > 0}
          onClose={() => setCount(0)}
          announcement={`${count()} selected`}
        >
          {actions(count())}
        </ActionBar>
      </div>
    );
  },
  play: async () => {
    const said = screen.getByRole("status");
    await expect(said).toHaveTextContent("");
    await userEvent.click(screen.getByRole("button", { name: "Choose one more" }));
    await atRest();
    await expect(said).toHaveTextContent("1 selected");
    await userEvent.click(screen.getByRole("button", { name: "Clear selection" }));
    await waitFor(() => expect(screen.queryByRole("group")).toBeNull());
    await expect(said).toHaveTextContent("");
  },
};

export const KeptMountedWhileClosed: Story = {
  args: { opened: false, keepMounted: true },
  play: async () => {
    const root = document.querySelector(".osechi-ActionBar-root");
    await expect(root).not.toBeVisible();
    await expect(root).toHaveTextContent("3 selected");
  },
};

export const Position: Story = {
  args: { position: { bottom: "md", left: "md" } },
  play: async () => {
    await expect(await gaps()).toMatchObject({ bottom: 16, left: 16 });
  },
};

export const ShadowAndRadius: Story = {
  args: { shadow: "none", radius: "xs" },
  play: async () => {
    const look = getComputedStyle(bar());
    await expect(look.boxShadow).toBe("none");
    await expect(Number.parseFloat(look.borderTopLeftRadius)).toBeLessThan(10);
  },
};

export const WithoutABorder: Story = {
  args: { withBorder: false },
  play: async () => {
    await expect(getComputedStyle(bar()).borderTopWidth).toBe("0px");
  },
};

export const WithBorder: Story = {
  args: { withBorder: true },
  play: async () => {
    await expect(getComputedStyle(bar()).borderTopWidth).toBe("1px");
  },
};

export const SlidesUp: Story = {
  args: { transitionProps: { transition: "slide-up", duration: 100, onEntered: fn() } },
  render: (args) => {
    const [opened, setOpened] = createSignal(false);
    return (
      <>
        <Button onClick={() => setOpened(true)}>Choose three</Button>
        {meta.render(
          merge(args, {
            get opened() {
              return opened();
            },
          }),
        )}
      </>
    );
  },
  play: async ({ args }) => {
    await userEvent.click(screen.getByRole("button", { name: "Choose three" }));
    await calledIn(args.transitionProps?.onEntered);
    await expect(bar()).toBeVisible();
  },
};

export const OverTheHomeIndicator: Story = {
  args: { affixProps: { withSafeArea: false }, zIndex: 10 },
  play: async () => {
    const around = bar().parentElement as HTMLElement;
    await expect(around).not.toHaveAttribute("data-with-safe-area");
    await expect(getComputedStyle(around).zIndex).toBe("10");
  },
};

export const ManyActionsInANarrowWindow: Story = {
  render: (args) => (
    <div
      data-testid="narrow window"
      style={{ contain: "paint", height: "14rem", width: "20rem", border: "1px solid" }}
    >
      <ActionBar {...args}>
        <span>3 selected</span>
        <ActionBar.Divider />
        <Button>Archive</Button>
        <Button>Move to a folder</Button>
        <Button>Delete</Button>
        <ActionBar.CloseButton aria-label="Clear selection" />
      </ActionBar>
    </div>
  ),
  play: async () => {
    await atRest();
    const box = screen.getByTestId("narrow window").getBoundingClientRect();
    for (const button of screen.getAllByRole("button")) {
      const { left, right } = button.getBoundingClientRect();
      await expect(left).toBeGreaterThanOrEqual(box.left);
      await expect(right).toBeLessThanOrEqual(box.right);
    }
  },
};

export const InAPortal: Story = {
  args: { withinPortal: true, portalProps: { reuseTargetNode: false, id: "story-bar-portal" } },
  play: async () => {
    await waitFor(() => expect(document.querySelector("#story-bar-portal")).not.toBeNull());
    await expect(document.querySelector("#story-bar-portal")).toContainElement(bar());
    await expect(screen.getByTestId("window")).not.toContainElement(bar());
  },
};
