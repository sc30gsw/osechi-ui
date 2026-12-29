import { Button, type FloatingPosition, Tooltip, type TooltipProps } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn, screen, userEvent, waitFor } from "storybook/test";
import { configuratorOf } from "#/configurator-story.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const save = "Save";
const label = "Saves the page";

const meta = {
  component: Tooltip,
  argTypes: argTypesOf(Tooltip),
  args: { label },
  render: (args: TooltipProps) => (
    <div style={{ padding: "8rem", "text-align": "center" }}>
      <Tooltip {...args}>
        <Button>{save}</Button>
      </Tooltip>
    </div>
  ),
} satisfies ComponentMeta<typeof Tooltip>;

export default meta;

type Story = ComponentStory<typeof meta>;

const target = () => screen.getByRole("button", { name: save });

const tooltip = () => document.querySelector<HTMLElement>(".osechi-Tooltip-root");

const arrow = () => document.querySelector<HTMLElement>(".osechi-Tooltip-arrow");

const settling = { timeout: 3000 };

const heard: string[] = [];
const drawn = { frames: 0 };

function note(what: string): void {
  heard.push(`${Math.round(performance.now())} ${what}`);
}

function watchPage(): void {
  heard.length = 0;
  drawn.frames = 0;
  note("watch");
  for (const type of [
    "pointerenter",
    "pointerleave",
    "mouseenter",
    "mouseleave",
    "mousemove",
    "pointerdown",
    "keydown",
    "focusin",
    "focusout",
  ]) {
    document.addEventListener(
      type,
      (event) => {
        const at = event.target;
        const point = event instanceof MouseEvent ? `${event.clientX},${event.clientY}` : "";
        note(
          `${type}${event.isTrusted ? "!" : ""} ${at instanceof Element ? at.tagName : "doc"} ${point}`,
        );
      },
      true,
    );
  }
  new MutationObserver((records) => {
    for (const { type, attributeName, target: at } of records) {
      if (at instanceof HTMLElement && at.matches(".osechi-Tooltip-root")) {
        note(`${type} ${attributeName ?? ""}=${at.getAttribute(attributeName ?? "")}`);
      } else if (type === "childList") {
        const inPage = tooltip();
        if (inPage !== null) note("tooltip in page");
      }
    }
  }).observe(document, { attributes: true, childList: true, subtree: true });
  const seen = new IntersectionObserver((entries) => {
    for (const { isIntersecting, boundingClientRect: box, rootBounds: root } of entries) {
      note(
        `intersects ${isIntersecting} ${box.x},${box.y},${box.width},${box.height} in ${root?.width}x${root?.height}`,
      );
    }
  });
  seen.observe(target());
  const count = () => {
    drawn.frames += 1;
    requestAnimationFrame(count);
  };
  requestAnimationFrame(count);
}

function stateOfThePage(found: HTMLElement): string {
  const look = getComputedStyle(found);
  const box = target().getBoundingClientRect();
  return [
    `connected=${found.isConnected} same=${found === tooltip()} open=${found.matches(":popover-open")}`,
    `display=${look.display} visibility=${look.visibility} opacity=${look.opacity}`,
    `attributes=${found.getAttributeNames().join(",")}`,
    `style=${found.getAttribute("style")}`,
    `animations=${found
      .getAnimations()
      .map((animation) => `${animation.playState}@${String(animation.currentTime)}`)
      .join(",")}`,
    `target=${box.x},${box.y},${box.width},${box.height} page=${innerWidth}x${innerHeight} ${document.visibilityState}`,
    `frames=${drawn.frames} now=${Math.round(performance.now())} timeline=${String(document.timeline.currentTime)}`,
    `heard=${heard.slice(0, 80).join(" | ")}`,
  ].join(" ## ");
}

async function shown(): Promise<HTMLElement> {
  await waitFor(() => expect(tooltip()?.matches(":popover-open")).toBe(true), settling);
  const found = tooltip();
  if (found === null) throw new Error("The story shows no tooltip.");
  try {
    await waitFor(() => expect(found).toBeVisible(), settling);
  } catch {
    throw new Error(`DIAG ${stateOfThePage(found)}`);
  }
  return found;
}

const isClosed = () => waitFor(() => expect(tooltip()).toBeNull(), settling);

const aWhile = () => new Promise((resolve) => setTimeout(resolve, 300));

async function staysClosed(): Promise<void> {
  await aWhile();
  await expect(tooltip()).toBeNull();
}

export const Configurator: Story = configuratorOf(meta);

export const OnHover: Story = {
  args: { defaultOpened: false, disabled: false },
  play: async () => {
    await expect(tooltip()).toBeNull();
    watchPage();
    await userEvent.hover(target());
    await expect(await shown()).toHaveTextContent(label);
    await expect(target()).toHaveAccessibleDescription(label);
    await userEvent.unhover(target());
    await isClosed();
  },
};

export const OnKeyboardFocus: Story = {
  play: async () => {
    await userEvent.tab();
    await expect(target()).toHaveFocus();
    await shown();
    await userEvent.tab();
    await isClosed();
  },
};

export const OpenAtFirst: Story = {
  args: { defaultOpened: true },
  play: async () => {
    await shown();
  },
};

export const HeldOpenByTheApp: Story = {
  args: { opened: true },
  play: async () => {
    await shown();
    await userEvent.keyboard("{Escape}");
    await aWhile();
    await expect(tooltip()).toBeVisible();
  },
};

export const HeldClosedByTheApp: Story = {
  args: { opened: false },
  play: async () => {
    await userEvent.hover(target());
    await staysClosed();
  },
};

export const Disabled: Story = {
  args: { disabled: true },
  play: async () => {
    await userEvent.hover(target());
    await staysClosed();
  },
};

export const AfterADelay: Story = {
  args: { openDelay: 200, closeDelay: 200 },
  play: async () => {
    await userEvent.hover(target());
    await expect(tooltip()).toBeNull();
    const found = await shown();
    await userEvent.unhover(target());
    await expect(found.matches(":popover-open")).toBe(true);
    await isClosed();
  },
};

export const OnAPress: Story = {
  args: { events: { click: true } },
  play: async () => {
    await userEvent.hover(target());
    await staysClosed();
    await userEvent.click(target());
    await shown();
    await userEvent.click(target());
    await isClosed();
  },
};

export const OnlyOnFocus: Story = {
  args: { events: { hover: false, focus: true } },
  play: async () => {
    await userEvent.hover(target());
    await staysClosed();
    await userEvent.tab();
    await shown();
  },
};

export const LetsThePointerIn: Story = {
  args: { interactive: true, defaultOpened: true },
  play: async () => {
    await expect(getComputedStyle(await shown()).pointerEvents).toBe("auto");
  },
};

export const LetsThePointerThrough: Story = {
  args: { interactive: false, defaultOpened: true },
  play: async () => {
    await expect(getComputedStyle(await shown()).pointerEvents).toBe("none");
  },
};

export const ClosesOnEscape: Story = {
  args: { closeOnEscape: true, defaultOpened: true },
  play: async () => {
    await shown();
    await userEvent.keyboard("{Escape}");
    await isClosed();
  },
};

export const StaysOpenOnEscape: Story = {
  args: { closeOnEscape: false, defaultOpened: true },
  play: async () => {
    await shown();
    await userEvent.keyboard("{Escape}");
    await aWhile();
    await expect(tooltip()).toBeVisible();
  },
};

export const ClosesOnAPressOutside: Story = {
  args: { closeOnClickOutside: true, defaultOpened: true },
  play: async ({ canvasElement }) => {
    await shown();
    await userEvent.click(canvasElement);
    await isClosed();
  },
};

export const StaysOpenOnAPressOutside: Story = {
  args: { closeOnClickOutside: false, defaultOpened: true },
  play: async ({ canvasElement }) => {
    await shown();
    await userEvent.click(canvasElement);
    await aWhile();
    await expect(tooltip()).toBeVisible();
  },
};

export const InAColour: Story = {
  args: { color: "blue.9", defaultOpened: true, withArrow: true },
  play: async () => {
    const { backgroundColor } = getComputedStyle(await shown());
    await expect(backgroundColor).not.toBe(getComputedStyle(document.body).backgroundColor);
    const pointer = arrow();
    await expect(pointer && getComputedStyle(pointer).backgroundColor).toBe(backgroundColor);
  },
};

const pale = "#ffec99";

export const WithDarkTextOnAPaleColour: Story = {
  args: { autoContrast: true, color: pale, defaultOpened: true },
  play: async () => {
    await expect(getComputedStyle(await shown()).color).not.toBe("rgb(255, 255, 255)");
  },
};

export const WithItsUsualTextOnAColour: Story = {
  args: { autoContrast: false, color: "#767676", defaultOpened: true },
  play: async () => {
    await expect(getComputedStyle(await shown()).color).toBe("rgb(255, 255, 255)");
  },
};

const longLabel =
  "Saves the page and all of its pictures, so that you can open it again without a network";

export const OnSeveralLines: Story = {
  args: { defaultOpened: true, label: longLabel, multiline: true, w: 220 },
  play: async () => {
    const found = await shown();
    await expect(found.offsetWidth).toBe(220);
    await expect(found.offsetHeight).toBeGreaterThan(40);
  },
};

export const OnOneLine: Story = {
  args: { defaultOpened: true, label: longLabel, multiline: false },
  play: async () => {
    await expect((await shown()).offsetHeight).toBeLessThan(40);
  },
};

export const WithItsOwnLook: Story = {
  args: { defaultOpened: true, id: "tip", radius: "sm", zIndex: 20 },
  play: async () => {
    const found = await shown();
    await expect(target()).toHaveAttribute("aria-describedby", "tip");
    const { borderTopLeftRadius, zIndex } = getComputedStyle(found);
    await expect({ borderTopLeftRadius, zIndex }).toEqual({
      borderTopLeftRadius: "4px",
      zIndex: "20",
    });
  },
};

export const WithAnArrow: Story = {
  args: { defaultOpened: true, withArrow: true },
  play: async () => {
    await shown();
    await expect(arrow()).toBeVisible();
  },
};

export const WithoutAnArrow: Story = {
  args: { defaultOpened: true, withArrow: false },
  play: async () => {
    await shown();
    await expect(arrow()).toBeNull();
  },
};

const wideArrow = {
  arrowOffset: 16,
  arrowRadius: 2,
  arrowSize: 10,
  defaultOpened: true,
  position: "top-start",
  withArrow: true,
} as const satisfies Story["args"];

export const WithAnArrowNearItsCorner: Story = {
  args: { ...wideArrow, arrowPosition: "side" },
  play: async () => {
    await shown();
    await expect(arrow()?.style.left).toBe("16px");
  },
};

export const WithAnArrowAtTheMiddleOfItsTarget: Story = {
  args: { ...wideArrow, arrowPosition: "center" },
  play: async () => {
    await shown();
    await expect(arrow()?.style.left).toContain("--arrow-offset");
  },
};

export const WithAnArrowMergedIntoItsCorner: Story = {
  args: { ...wideArrow, arrowPosition: "merge" },
  play: async () => {
    await expect(getComputedStyle(await shown()).borderBottomLeftRadius).toBe("0px");
  },
};

export const FadesIn: Story = {
  args: { transitionProps: { transition: "fade", duration: 50, onEntered: fn(), onExited: fn() } },
  play: async ({ args }) => {
    await userEvent.hover(target());
    await shown();
    await waitFor(() => expect(args.transitionProps?.onEntered).toHaveBeenCalledOnce());
    await userEvent.unhover(target());
    await isClosed();
    await waitFor(() => expect(args.transitionProps?.onExited).toHaveBeenCalledOnce());
  },
};

function placedAt(position: FloatingPosition): Story {
  return {
    tags: ["play-fn"],
    args: {
      defaultOpened: true,
      middlewares: { flip: false, shift: false },
      position,
      withArrow: true,
    },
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
  args: { defaultOpened: true, offset: 20, position: "right", transitionProps: { duration: 0 } },
  play: async () => {
    const found = await shown();
    await waitFor(() =>
      expect(
        Math.round(found.getBoundingClientRect().left - target().getBoundingClientRect().right),
      ).toBe(20),
    );
  },
};

function movesTheTargetTo(top: string): void {
  Object.assign(target().style, { position: "fixed", left: "8rem", top });
  window.dispatchEvent(new Event("resize"));
}

export const FlipsWhereItHasNoRoom: Story = {
  args: { defaultOpened: true, onPositionChange: fn(), position: "top" },
  play: async ({ args }) => {
    const found = await shown();
    movesTheTargetTo("2px");
    await waitFor(() => expect(found).toHaveAttribute("data-position", "bottom"));
    await expect(args.onPositionChange).toHaveBeenCalledWith("bottom");
  },
};

export const HiddenWhileItsTargetIsOutOfView: Story = {
  args: { defaultOpened: true, hideDetached: true },
  play: async () => {
    const found = await shown();
    movesTheTargetTo("-20rem");
    await waitFor(() => expect(found).not.toBeVisible());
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

const terms = () => screen.getByRole("link");

const middleOf = ({ left, width }: DOMRect) => Math.round(left + width / 2);

const besideTermsThatWrap = (args: TooltipProps) => (
  <p style={{ margin: "6rem" }}>
    Before you go on, read the{" "}
    <Tooltip {...args}>
      <a href="#terms">
        terms
        <br />
        of the service
      </a>
    </Tooltip>{" "}
    first.
  </p>
);

export const BesideTheFirstLineOfItsTarget: Story = {
  args: { defaultOpened: true, inline: true, transitionProps: { duration: 0 } },
  render: besideTermsThatWrap,
  play: async () => {
    const found = await shown();
    const [firstLine] = terms().getClientRects();
    if (firstLine === undefined) throw new Error("The link has no line.");
    await waitFor(() =>
      expect(Math.abs(middleOf(found.getBoundingClientRect()) - middleOf(firstLine))).toBeLessThan(
        2,
      ),
    );
  },
};

export const BesideAllLinesOfItsTarget: Story = {
  args: { defaultOpened: true, inline: false, transitionProps: { duration: 0 } },
  render: besideTermsThatWrap,
  play: async () => {
    const found = await shown();
    await waitFor(() =>
      expect(
        Math.abs(
          middleOf(found.getBoundingClientRect()) - middleOf(terms().getBoundingClientRect()),
        ),
      ).toBeLessThan(2),
    );
  },
};

export const ForAnElementElsewhere: Story = {
  args: { target: "#print" },
  render: (args) => (
    <div style={{ padding: "8rem", "text-align": "center" }}>
      <Button id="print">Print</Button>
      <Tooltip {...args} />
    </div>
  ),
  play: async () => {
    await userEvent.hover(screen.getByRole("button", { name: "Print" }));
    await shown();
  },
};

export const KeptWhileClosed: Story = {
  args: { keepMounted: true },
  play: async () => {
    await expect(tooltip()).not.toBeNull();
    await expect(tooltip()).not.toBeVisible();
  },
};

export const LeavesThePageWhileClosed: Story = {
  args: { keepMounted: false },
  play: async () => {
    await expect(tooltip()).toBeNull();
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
