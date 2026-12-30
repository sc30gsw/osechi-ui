import { expect, fireEvent, waitFor } from "storybook/test";
import { dialogAfterOpening, entered } from "#/modal-plays.ts";

type Canvas = Parameters<typeof dialogAfterOpening>[0];

type Play = (context: { readonly canvas: Canvas }) => Promise<void>;

type Point = readonly [x: number, y: number];

function partOf(dialog: HTMLElement, part: string): HTMLElement {
  const found = dialog.querySelector<HTMLElement>(`.osechi-DrawerContent-${part}`);
  if (found === null) throw new Error(`the Drawer drew no ${part}`);
  return found;
}

const middleOf = (element: Element): Point => {
  const { left, top, width, height } = element.getBoundingClientRect();
  return [left + width / 2, top + height / 2];
};

async function pointer(on: Element, type: string, [clientX, clientY]: Point): Promise<void> {
  const init = { bubbles: true, cancelable: true, isPrimary: true, pointerId: 1, button: 0 };
  await fireEvent(on, new PointerEvent(type, { ...init, clientX, clientY }));
}

async function pull(on: Element, by: Point, waits = 150): Promise<void> {
  const [x, y] = middleOf(on);
  const [byX, byY] = by;
  await pointer(on, "pointerdown", [x, y]);
  await pointer(on, "pointermove", [x + byX / 2, y + byY / 2]);
  await pointer(on, "pointermove", [x + byX, y + byY]);
  await new Promise((resolve) => setTimeout(resolve, waits));
  await pointer(on, "pointerup", [x + byX, y + byY]);
}

const boxOf = (dialog: HTMLElement) => dialog.getBoundingClientRect();

const farPull = async (canvas: Canvas) => {
  const dialog = await dialogAfterOpening(canvas);
  await pull(partOf(dialog, "viewport"), [-boxOf(dialog).width * 0.6, 0]);
  return dialog;
};

const near = (value: number, expected: number) => Math.abs(value - expected) <= 1;

const heard: string[] = [];
const eventsToHear = ["pointerdown", "pointermove", "pointerup", "pointercancel", "resize"];
const hearEvents = () => {
  if (heard.length > 0) return;
  heard.push("heard");
  for (const type of eventsToHear) {
    const hear = (event: Event) => {
      const { pointerId, buttons } = event as PointerEvent;
      heard.push(
        `${type} ${event.isTrusted} ${pointerId} ${buttons} ${Math.round(event.timeStamp)}`,
      );
    };
    window.addEventListener(type, hear, { capture: true });
  }
};

const restsAt = async (dialog: HTMLElement, height: number) => {
  hearEvents();
  const started = performance.now();
  const heights: number[] = [];
  let frames = 0;
  const count = () => {
    frames += 1;
    requestAnimationFrame(count);
  };
  requestAnimationFrame(count);
  await waitFor(() => {
    const now = boxOf(dialog).height;
    heights.push(Math.round(now));
    if (near(now, height)) return;
    const moving = dialog
      .getAnimations()
      .map((each) => `${each.playState} ${Number(each.currentTime)}`);
    const attributes = [...dialog.attributes].map(({ name, value }) => `${name}=${value}`);
    throw new Error(
      [
        `The Drawer is not ${height} high but ${heights.join(" ")}`,
        `from ${Math.round(started)} to ${Math.round(performance.now())} in ${frames} frames`,
        `page ${innerHeight} top ${getComputedStyle(dialog).top}`,
        moving.join(", "),
        attributes.filter((each) => !each.startsWith("class")).join(" "),
        heard.slice(-12).join(", "),
      ].join("; "),
    );
  });
};

const atSide =
  (side: "top" | "right" | "bottom" | "left"): Play =>
  async ({ canvas }) => {
    const dialog = await dialogAfterOpening(canvas);
    await expect(dialog).toHaveAttribute("data-position", side);
    const box = boxOf(dialog);
    const page = { top: 0, left: 0, right: innerWidth, bottom: innerHeight };
    await expect(near(box[side], page[side])).toBe(true);
  };

export const drawerPlays = {
  atTheLeft: atSide("left"),
  atTheRight: atSide("right"),
  atTheTop: atSide("top"),
  atTheBottom: atSide("bottom"),
  closesWhenPulledFar: async ({ canvas }) => {
    const dialog = await farPull(canvas);
    await waitFor(() => expect(dialog).not.toBeVisible());
  },
  staysWhenPulledWithoutSwipe: async ({ canvas }) => {
    const dialog = await farPull(canvas);
    await expect(near(boxOf(dialog).left, 0)).toBe(true);
    await expect(dialog).toBeVisible();
  },
  staysWhenPulledUnderItsThreshold: async ({ canvas }) => {
    const dialog = await farPull(canvas);
    await waitFor(() => expect(near(boxOf(dialog).left, 0)).toBe(true));
    await expect(dialog).toBeVisible();
  },
  closesByItsHandle: async ({ canvas }) => {
    const dialog = await dialogAfterOpening(canvas);
    await pull(partOf(dialog, "handle"), [0, boxOf(dialog).height * 0.6]);
    await waitFor(() => expect(dialog).not.toBeVisible());
  },
  handleOutside: async ({ canvas }) => {
    const dialog = await dialogAfterOpening(canvas);
    await expect(boxOf(partOf(dialog, "handle")).bottom).toBeLessThanOrEqual(boxOf(dialog).top);
  },
  handleInside: async ({ canvas }) => {
    const dialog = await dialogAfterOpening(canvas);
    await expect(boxOf(partOf(dialog, "handle")).top).toBeGreaterThan(boxOf(dialog).top);
  },
  withoutAHandle: async ({ canvas }) => {
    const dialog = await dialogAfterOpening(canvas);
    await expect(dialog.querySelector(".osechi-DrawerContent-handle")).toBeNull();
  },
  restsAtHalf: async ({ canvas }) => {
    const dialog = await dialogAfterOpening(canvas);
    await restsAt(dialog, innerHeight / 2);
  },
  movesBetweenItsSnapPoints: async ({ canvas }) => {
    const dialog = await dialogAfterOpening(canvas);
    await restsAt(dialog, innerHeight / 2);
    await pull(partOf(dialog, "handle"), [0, -innerHeight * 0.4]);
    await restsAt(dialog, innerHeight);
  },
  coversThePage: async ({ canvas }) => {
    const dialog = await dialogAfterOpening(canvas);
    await expect(dialog).toHaveAttribute("data-full-screen");
    await expect(near(boxOf(dialog).width, innerWidth)).toBe(true);
    await expect(near(boxOf(dialog).height, innerHeight)).toBe(true);
  },
  leavesPartOfThePage: async ({ canvas }) => {
    const dialog = await dialogAfterOpening(canvas);
    await expect(dialog).not.toHaveAttribute("data-full-screen");
    await expect(boxOf(dialog).width).toBeLessThan(innerWidth);
  },
  withItsOwnLook: async ({ canvas }) => {
    const dialog = await dialogAfterOpening(canvas);
    const { left, top } = boxOf(dialog);
    await expect([Math.round(left), Math.round(top)]).toEqual([16, 16]);
    await expect(getComputedStyle(dialog).borderTopLeftRadius).toBe("12px");
  },
  fitsItsContent: async ({ canvas }) => {
    const dialog = await dialogAfterOpening(canvas);
    await expect(boxOf(dialog).height).toBeLessThan(innerHeight / 2);
  },
} satisfies Record<string, Play>;

const stuck = (dialog: HTMLElement, element: "header" | "footer") => {
  const found = dialog.querySelector(element);
  if (found === null) throw new Error(`the Drawer drew no ${element}`);
  return found;
};

export const sticks =
  (element: "header" | "footer", sticky: boolean): Play =>
  async ({ canvas }) => {
    const dialog = await dialogAfterOpening(canvas);
    await entered(dialog);
    await expect(getComputedStyle(stuck(dialog, element)).position).toBe(
      sticky ? "sticky" : "static",
    );
  };
