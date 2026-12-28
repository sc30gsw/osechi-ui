import {
  Button,
  type FloatingPosition,
  Mark,
  Modal,
  Popover,
  type PopoverProps,
  Text,
  TextInput,
} from "@osechi/core";
import { createDisclosure } from "@osechi/primitives";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn, screen, userEvent, waitFor, within } from "storybook/test";
import { configuratorOf } from "#/configurator-story.tsx";
import { drawnIn, drawnUntil, isVisible } from "#/popover-plays.ts";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const opener = "Edit profile";

const meta = {
  component: Popover,
  argTypes: argTypesOf(Popover),
  render: (args: PopoverProps) => (
    <div style={{ padding: "8rem", "text-align": "center" }}>
      <Popover {...args}>
        <Popover.Target>
          <Button>{opener}</Button>
        </Popover.Target>
        <Popover.Dropdown data-testid="dropdown">
          <TextInput label="Name" />
        </Popover.Dropdown>
      </Popover>
    </div>
  ),
} satisfies ComponentMeta<typeof Popover>;

export default meta;

type Story = ComponentStory<typeof meta>;

const target = () => screen.getByRole("button", { name: opener });

const dropdown = () => screen.queryByTestId("dropdown");

const field = () => screen.getByLabelText("Name", { selector: "input" });

const part = (name: "arrow" | "overlay") =>
  document.querySelector<HTMLElement>(`.osechi-Popover-${name}`);

async function shown(): Promise<HTMLElement> {
  const found = await screen.findByTestId("dropdown");
  await drawnIn(found);
  return found;
}

const isClosed = () => waitFor(() => expect(dropdown()).toBeNull());

const aWhile = () => new Promise((resolve) => setTimeout(resolve, 300));

async function pressesTheTarget(): Promise<HTMLElement> {
  await userEvent.click(target());
  return shown();
}

async function escapesFromTheField(): Promise<void> {
  await userEvent.click(field());
  await userEvent.keyboard("{Escape}");
}

function pressesWhatStops(canvasElement: HTMLElement): void {
  const stops = document.createElement("i");
  stops.addEventListener("mousedown", (event) => event.stopPropagation());
  canvasElement.append(stops);
  stops.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
  stops.remove();
}

export const Configurator: Story = configuratorOf(meta);

export const Closed: Story = {
  args: { defaultOpened: false },
  play: async () => {
    await expect(target()).toHaveAttribute("aria-expanded", "false");
    await expect(dropdown()).toBeNull();
  },
};

export const OpenAtFirst: Story = {
  args: { defaultOpened: true },
  play: async () => {
    await shown();
  },
};

export const OpensAndClosesByItsTarget: Story = {
  args: {
    disabled: false,
    onChange: fn(),
    onOpen: fn(),
    onClose: fn(),
    onEnterTransitionEnd: fn(),
    onExitTransitionEnd: fn(),
    transitionProps: { transition: "pop", duration: 50 },
  },
  play: async ({ args }) => {
    await pressesTheTarget();
    await waitFor(() => expect(args.onEnterTransitionEnd).toHaveBeenCalledOnce());
    await userEvent.click(target());
    await isClosed();
    await waitFor(() => expect(args.onExitTransitionEnd).toHaveBeenCalledOnce());
    await expect(args.onChange).toHaveBeenCalledTimes(2);
    await expect(args.onOpen).toHaveBeenCalledOnce();
    await expect(args.onClose).toHaveBeenCalledOnce();
  },
};

const textLook = {
  position: "bottom",
  shadow: "md",
  width: 200,
  withArrow: true,
} as const satisfies Story["args"];

export const WithText: Story = {
  args: textLook,
  render: (args) => (
    <div style={{ padding: "8rem", "text-align": "center" }}>
      <Popover {...args}>
        <Popover.Target>
          <Button>{opener}</Button>
        </Popover.Target>
        <Popover.Dropdown data-testid="dropdown">
          <Text size="xs">Your name and picture are shown to everyone in the team</Text>
        </Popover.Dropdown>
      </Popover>
    </div>
  ),
  play: async () => {
    const text = within(await pressesTheTarget()).getByText(/^Your name and picture/);
    await expect(text).toBeVisible();
    await expect(getComputedStyle(text).fontSize).toBe("12px");
  },
};

function OpensWhileHovered(args: PopoverProps) {
  const [opened, { open, close }] = createDisclosure(false);
  return (
    <div style={{ padding: "8rem", "text-align": "center" }}>
      <Popover {...args} opened={opened()}>
        <Popover.Target>
          <Button onMouseEnter={open} onMouseLeave={close}>
            {opener}
          </Button>
        </Popover.Target>
        <Popover.Dropdown data-testid="dropdown" style={{ "pointer-events": "none" }}>
          <Text size="sm">Change your name and picture</Text>
        </Popover.Dropdown>
      </Popover>
    </div>
  );
}

export const ShownOnHover: Story = {
  args: { ...textLook, onClose: fn(), onOpen: fn() },
  render: (args) => <OpensWhileHovered {...args} />,
  play: async ({ args }) => {
    await userEvent.hover(target());
    const found = await shown();
    await expect(getComputedStyle(found).pointerEvents).toBe("none");
    await userEvent.unhover(target());
    await isClosed();
    await expect(args.onOpen).toHaveBeenCalledOnce();
    await expect(args.onClose).toHaveBeenCalledOnce();
  },
};

export const Disabled: Story = {
  args: { disabled: true },
  play: async () => {
    await userEvent.click(target());
    await aWhile();
    await expect(dropdown()).toBeNull();
  },
};

export const HeldOpenByTheApp: Story = {
  args: { opened: true },
  play: async () => {
    await shown();
    await userEvent.click(target());
    await aWhile();
    await expect(dropdown()).toBeVisible();
  },
};

export const HeldClosedByTheApp: Story = {
  args: { opened: false },
  play: async () => {
    await userEvent.click(target());
    await aWhile();
    await expect(dropdown()).toBeNull();
  },
};

export const ClosesOnAPressOutside: Story = {
  args: { closeOnClickOutside: true, defaultOpened: true, onDismiss: fn() },
  play: async ({ args, canvasElement }) => {
    await shown();
    await userEvent.click(canvasElement);
    await isClosed();
    await expect(args.onDismiss).toHaveBeenCalledOnce();
  },
};

export const StaysOpenOnAPressOutside: Story = {
  args: { closeOnClickOutside: false, defaultOpened: true },
  play: async ({ canvasElement }) => {
    await shown();
    await userEvent.click(canvasElement);
    await aWhile();
    await expect(dropdown()).toBeVisible();
  },
};

export const HearsAPressOutsideThatStops: Story = {
  args: { clickOutsideCapture: true, clickOutsideEvents: ["mousedown"], defaultOpened: true },
  play: async ({ canvasElement }) => {
    await shown();
    pressesWhatStops(canvasElement);
    await isClosed();
  },
};

export const MissesAPressOutsideThatStops: Story = {
  args: { clickOutsideCapture: false, defaultOpened: true },
  play: async ({ canvasElement }) => {
    await shown();
    pressesWhatStops(canvasElement);
    await aWhile();
    await expect(dropdown()).toBeVisible();
  },
};

export const ClosesOnEscapeInTheDropdown: Story = {
  args: { closeOnEscape: true },
  play: async () => {
    await pressesTheTarget();
    await escapesFromTheField();
    await isClosed();
    await waitFor(() => expect(target()).toHaveFocus());
  },
};

export const StaysOpenOnEscape: Story = {
  args: { closeOnEscape: false },
  play: async () => {
    await pressesTheTarget();
    await escapesFromTheField();
    await aWhile();
    await expect(dropdown()).toBeVisible();
  },
};

export const TrapsFocus: Story = {
  args: { trapFocus: true },
  play: async () => {
    await pressesTheTarget();
    await waitFor(() => expect(field()).toHaveFocus());
  },
};

export const LeavesFocusOnTheTarget: Story = {
  args: { trapFocus: false },
  play: async () => {
    await pressesTheTarget();
    await aWhile();
    await expect(target()).toHaveFocus();
  },
};

export const GivesFocusBack: Story = {
  args: { returnFocus: true },
  play: async () => {
    await pressesTheTarget();
    await userEvent.click(field());
    target().click();
    await isClosed();
    await waitFor(() => expect(target()).toHaveFocus());
  },
};

export const GivesNoFocusBack: Story = {
  args: { returnFocus: false },
  play: async () => {
    await pressesTheTarget();
    await userEvent.click(field());
    target().click();
    await isClosed();
    await aWhile();
    await expect(target()).not.toHaveFocus();
  },
};

const wideArrow = {
  arrowSize: 12,
  arrowOffset: 16,
  arrowRadius: 2,
  defaultOpened: true,
  position: "bottom-start",
  withArrow: true,
} as const satisfies Story["args"];

export const WithAnArrowNearItsCorner: Story = {
  args: { ...wideArrow, arrowPosition: "side" },
  play: async () => {
    await shown();
    await expect(part("arrow")?.style.left).toBe("16px");
  },
};

export const WithAnArrowAtTheMiddleOfItsTarget: Story = {
  args: { ...wideArrow, arrowPosition: "center" },
  play: async () => {
    await shown();
    await expect(part("arrow")?.style.left).toContain("--arrow-offset");
  },
};

export const WithAnArrowMergedIntoItsCorner: Story = {
  args: { ...wideArrow, arrowPosition: "merge" },
  play: async () => {
    await expect(getComputedStyle(await shown()).borderTopLeftRadius).toBe("0px");
  },
};

export const WithoutAnArrow: Story = {
  args: { defaultOpened: true, withArrow: false },
  play: async () => {
    await shown();
    await expect(part("arrow")).toBeNull();
  },
};

export const WithAnArrow: Story = {
  args: { defaultOpened: true, withArrow: true },
  play: async () => {
    await shown();
    await expect(part("arrow")).toBeVisible();
  },
};

export const WithAnOverlay: Story = {
  args: { defaultOpened: true, overlayProps: { blur: 2 }, withOverlay: true },
  play: async () => {
    await shown();
    const overlay = part("overlay");
    await expect(overlay && getComputedStyle(overlay).backdropFilter).toBe("blur(2px)");
  },
};

export const WithoutAnOverlay: Story = {
  args: { defaultOpened: true, withOverlay: false },
  play: async () => {
    await shown();
    await expect(part("overlay")).toBeNull();
  },
};

export const WithItsOwnLook: Story = {
  args: { defaultOpened: true, id: "profile", radius: "sm", shadow: "xl", width: 280, zIndex: 20 },
  play: async () => {
    const found = await shown();
    await expect(target()).toHaveAttribute("id", "profile");
    await expect(found).toHaveAttribute("id", "profile-dropdown");
    const { borderTopLeftRadius, width, zIndex } = getComputedStyle(found);
    await expect({ borderTopLeftRadius, width, zIndex }).toEqual({
      borderTopLeftRadius: "4px",
      width: "280px",
      zIndex: "20",
    });
  },
};

function placedAt(position: FloatingPosition): Story {
  return {
    tags: ["play-fn"],
    args: { defaultOpened: true, middlewares: { flip: false, shift: false }, position },
    play: async () => {
      await expect(await shown()).toHaveAttribute("data-position", position);
    },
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

export const TwentyPixelsAway: Story = {
  args: {
    defaultOpened: true,
    middlewares: { flip: false, shift: false },
    offset: 20,
    onPositionChange: fn(),
    position: "right",
  },
  play: async () => {
    const found = await shown();
    await expect(found).toHaveAttribute("data-position", "right");
    const gap = () => found.getBoundingClientRect().left - target().getBoundingClientRect().right;
    await drawnUntil(() => Math.round(gap()) === 20, "the dropdown is not 20 pixels away");
  },
};

export const MovedAlongBothAxes: Story = {
  args: {
    defaultOpened: true,
    middlewares: { flip: false, shift: false },
    offset: { mainAxis: 24, crossAxis: 40 },
    position: "bottom-start",
  },
  play: async () => {
    const found = await shown();
    await drawnUntil(() => {
      const panel = found.getBoundingClientRect();
      const { bottom, left } = target().getBoundingClientRect();
      return Math.round(panel.top - bottom) === 24 && Math.round(panel.left - left) === 40;
    }, "the dropdown is not 24 pixels below and 40 pixels along its target");
  },
};

const wrappedText = "a dish that is served at the start of the year";

function besideItsWrappedText(inline: boolean): Story {
  return {
    tags: ["play-fn"],
    args: { defaultOpened: true, middlewares: { flip: false, inline }, position: "bottom" },
    render: (args) => (
      <Text style={{ width: "14rem", padding: "6rem 2rem" }}>
        Osechi is the name for{" "}
        <Popover {...args}>
          <Popover.Target>
            <Mark role="button" tabindex={0}>
              {wrappedText}
            </Mark>
          </Popover.Target>
          <Popover.Dropdown data-testid="dropdown">New year</Popover.Dropdown>
        </Popover>
        .
      </Text>
    ),
    play: async () => {
      const found = await shown();
      const text = screen.getByText(wrappedText);
      const lines = [...text.getClientRects()];
      const middleOf = ({ left, width }: DOMRect) => left + width / 2;
      await expect(lines.length).toBeGreaterThan(1);
      const last = lines.at(-1);
      if (last === undefined) throw new Error("The text has no line.");
      const all = text.getBoundingClientRect();
      await expect(Math.abs(middleOf(all) - middleOf(last))).toBeGreaterThan(4);
      const beside = inline ? last : all;
      await drawnUntil(
        () => Math.abs(middleOf(found.getBoundingClientRect()) - middleOf(beside)) < 2,
        "the dropdown is not in the middle of its text",
      );
    },
  };
}

export const BesideOneLineOfItsText: Story = {
  ...besideItsWrappedText(true),
  play: besideItsWrappedText(true).play,
};

export const BesideAllLinesOfItsText: Story = {
  ...besideItsWrappedText(false),
  play: besideItsWrappedText(false).play,
};

function movesTheTargetTo(top: string): void {
  Object.assign(target().style, { position: "fixed", left: "8rem", top });
  window.dispatchEvent(new Event("resize"));
}

export const KeepsItsSideWhileOpen: Story = {
  args: { defaultOpened: true, onPositionChange: fn(), preventPositionChangeWhenVisible: true },
  play: async ({ args }) => {
    const found = await shown();
    movesTheTargetTo("20px");
    await aWhile();
    movesTheTargetTo("calc(100vh - 3rem)");
    await aWhile();
    await expect(found).toHaveAttribute("data-position", "bottom");
    await expect(args.onPositionChange).not.toHaveBeenCalled();
  },
};

export const ChangesItsSideWhileOpen: Story = {
  args: { defaultOpened: true, onPositionChange: fn(), preventPositionChangeWhenVisible: false },
  play: async ({ args }) => {
    const found = await shown();
    movesTheTargetTo("calc(100vh - 3rem)");
    await drawnUntil(() => found.dataset["position"] === "top", "the dropdown is not above");
    await expect(args.onPositionChange).toHaveBeenCalledWith("top");
  },
};

export const HiddenWhileItsTargetIsOutOfView: Story = {
  args: { defaultOpened: true, hideDetached: true },
  play: async () => {
    const found = await shown();
    movesTheTargetTo("-20rem");
    await drawnUntil(() => !isVisible(found), "the dropdown is still visible");
  },
};

export const ShownWhileItsTargetIsOutOfView: Story = {
  args: { defaultOpened: true, hideDetached: false },
  play: async () => {
    const found = await shown();
    movesTheTargetTo("-20rem");
    await aWhile();
    await expect(found).toBeVisible();
  },
};

export const KeptWhileClosed: Story = {
  args: { keepMounted: true, keepMountedMode: "activity" },
  play: async () => {
    const found = dropdown();
    await expect(found).not.toBeVisible();
    await expect(found?.style.display).toBe("");
  },
};

export const KeptWhileClosedByItsStyle: Story = {
  args: { keepMounted: true, keepMountedMode: "display-none" },
  play: async () => {
    await expect(dropdown()?.style.display).toBe("none");
  },
};

export const LeavesThePageWhileClosed: Story = {
  args: { keepMounted: false },
  play: async () => {
    await expect(dropdown()).toBeNull();
  },
};

export const InAPortal: Story = {
  args: { defaultOpened: true, portalProps: { reuseTargetNode: false }, withinPortal: true },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.contains(await shown())).toBe(false);
  },
};

export const InPlace: Story = {
  args: { defaultOpened: true, withinPortal: false },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.contains(await shown())).toBe(true);
  },
};

export const ADialogOfItsTarget: Story = {
  args: { defaultOpened: true, withRoles: true },
  play: async () => {
    await shown();
    await expect(screen.getByRole("dialog", { name: opener })).toBeVisible();
  },
};

export const WithoutRoles: Story = {
  args: { defaultOpened: true, withRoles: false },
  play: async () => {
    await expect(await shown()).not.toHaveAttribute("role");
    await expect(target()).not.toHaveAttribute("aria-expanded");
  },
};

export const InAModalThatStaysOpen: Story = {
  args: { onDismiss: fn() },
  render: (args) => {
    const [opened, { close }] = createDisclosure(true);
    return (
      <Modal
        label="Settings"
        opened={opened()}
        onClose={close}
        closeOnClickOutside={false}
        closeButtonProps={{ "aria-label": "Close settings" }}
        centered
      >
        <Popover {...args}>
          <Popover.Target>
            <Button>{opener}</Button>
          </Popover.Target>
          <Popover.Dropdown data-testid="dropdown">
            <TextInput label="Name" />
          </Popover.Dropdown>
        </Popover>
      </Modal>
    );
  },
  play: async ({ args }) => {
    await drawnIn(await screen.findByRole("button", { name: opener }));
    await pressesTheTarget();
    const overlay = document.querySelector<HTMLElement>(".osechi-Modal-overlay");
    if (overlay === null) throw new Error("The Modal has no overlay.");
    await userEvent.click(overlay);
    await isClosed();
    await aWhile();
    await expect(args.onDismiss).toHaveBeenCalledOnce();
    await expect(target()).toBeVisible();
  },
};
