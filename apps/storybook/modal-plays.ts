import { drawnUntil } from "../../packages/core/drawn-until.ts";
import { expect, fn, type Mock, userEvent, waitFor, within } from "storybook/test";

type Canvas = ReturnType<typeof within>;

type Play = (context: { readonly canvas: Canvas }) => Promise<void>;

type TransitionHandlers = {
  readonly onEnterTransitionEnd: Mock;
  readonly onExitTransitionEnd: Mock;
};

export const opener = "Open settings";

export const onPage = () => within(document.body);

const settles = () => new Promise((resolve) => setTimeout(resolve, 400));

export async function entered(dialog: HTMLElement): Promise<void> {
  await drawnUntil(
    () => !dialog.hasAttribute("data-starting-style") && dialog.getAnimations().length === 0,
    "the dialog is still entering",
  );
}

const pageScrollLocked = () =>
  [document.documentElement, document.body].some((node) =>
    ["hidden", "clip"].includes(getComputedStyle(node).overflow),
  );

export async function dialogAfterOpening(canvas: Canvas): Promise<HTMLElement> {
  await userEvent.click(canvas.getByRole("button", { name: opener }));
  const dialog = await onPage().findByRole("dialog", { name: "Settings" });
  await entered(dialog);
  await expect(dialog).toBeVisible();
  return dialog;
}

export function overlayOf(dialog: HTMLElement): HTMLElement | null {
  return dialog.parentElement?.querySelector<HTMLElement>("[data-slot=dialog-backdrop]") ?? null;
}

function drawnOverlayOf(dialog: HTMLElement): HTMLElement {
  const overlay = overlayOf(dialog);
  if (overlay === null) throw new Error("the dialog drew no overlay");
  return overlay;
}

function rootOf(input: HTMLElement): Element {
  const root = input.closest("[class*=osechi-ModalRoot-root], [class*=osechi-DrawerRoot-root]");
  if (root === null) throw new Error("the kept content has no root");
  return root;
}

const closeButtonOf = (dialog: HTMLElement) =>
  within(dialog).getByRole("button", { name: "Close" });

const nameInput = () => onPage().queryByLabelText("Name", { selector: "input" });

async function closedByItsCloseButton(canvas: Canvas): Promise<void> {
  const dialog = await dialogAfterOpening(canvas);
  await userEvent.click(closeButtonOf(dialog));
  await waitFor(() => expect(dialog).not.toBeVisible());
}

export const afterOpening =
  (check: (dialog: HTMLElement) => Promise<void>): Play =>
  async ({ canvas }) =>
    check(await dialogAfterOpening(canvas));

export const modalPlays = {
  closedByItsCloseButton: async ({ canvas }) => {
    await expect(onPage().queryByRole("dialog")).toBeNull();
    await closedByItsCloseButton(canvas);
  },
  closesOnEscape: async ({ canvas }) => {
    const dialog = await dialogAfterOpening(canvas);
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(dialog).not.toBeVisible());
  },
  staysOpenOnEscape: async ({ canvas }) => {
    const dialog = await dialogAfterOpening(canvas);
    await userEvent.keyboard("{Escape}");
    await settles();
    await expect(dialog).toBeVisible();
  },
  closesOnAPressOutside: async ({ canvas }) => {
    const dialog = await dialogAfterOpening(canvas);
    await userEvent.click(drawnOverlayOf(dialog));
    await waitFor(() => expect(dialog).not.toBeVisible());
  },
  staysOpenOnAPressOutside: async ({ canvas }) => {
    const dialog = await dialogAfterOpening(canvas);
    await userEvent.click(drawnOverlayOf(dialog));
    await settles();
    await expect(dialog).toBeVisible();
  },
  drawsAnOverlay: async ({ canvas }) => {
    const dialog = await dialogAfterOpening(canvas);
    await expect(getComputedStyle(drawnOverlayOf(dialog)).backgroundColor).not.toBe(
      "rgba(0, 0, 0, 0)",
    );
  },
  rendersInAPortal: async ({ canvas }) => {
    const dialog = await dialogAfterOpening(canvas);
    await expect(dialog.closest("[data-portal]")).not.toBeNull();
    await expect(canvas.queryByRole("dialog")).toBeNull();
  },
  rendersInPlace: async ({ canvas }) => {
    const dialog = await dialogAfterOpening(canvas);
    await expect(dialog.closest("[data-portal]")).toBeNull();
    await expect(canvas.getByRole("dialog", { name: "Settings" })).toBe(dialog);
  },
  isHiddenByItsRoot: async () => {
    await settles();
    await expect(onPage().queryByRole("dialog")).toBeNull();
    const kept = document.querySelector("[data-slot=dialog-content]");
    await expect(kept).toHaveTextContent("Settings");
    await expect(kept).not.toBeVisible();
  },
  scrollsInItsScrollArea: async ({ canvas }) => {
    const dialog = await dialogAfterOpening(canvas);
    const area = dialog.querySelector("[data-scroll-area]");
    await expect(area).toContainElement(within(dialog).getByRole("heading", { name: "Settings" }));
    await expect(dialog.scrollHeight).toBe(dialog.clientHeight);
  },
  keepsItsContentWhileClosed: async () => {
    await expect(nameInput()).toBeInTheDocument();
    await expect(onPage().queryByRole("dialog", { name: "Settings" })).toBeNull();
  },
  dropsItsContentWhileClosed: async ({ canvas }) => {
    const dialog = await dialogAfterOpening(canvas);
    await expect(nameInput()).toBeInTheDocument();
    await userEvent.click(closeButtonOf(dialog));
    await waitFor(() => expect(nameInput()).not.toBeInTheDocument());
  },
  keepsItsContentByActivity: async () => {
    const input = onPage().getByLabelText("Name", { selector: "input" });
    await expect(input).not.toBeVisible();
    await expect(getComputedStyle(rootOf(input)).display).not.toBe("none");
  },
  hidesItsKeptContentByDisplayNone: async () => {
    const input = onPage().getByLabelText("Name", { selector: "input" });
    await expect(input).not.toBeVisible();
    await expect(getComputedStyle(rootOf(input)).display).toBe("none");
  },
  letsFocusLeave: async ({ canvas }) => {
    await dialogAfterOpening(canvas);
    await settles();
    const behind = canvas.getByRole("button", { name: opener });
    behind.focus();
    await expect(behind).toHaveFocus();
  },
  keepsFocusInside: async ({ canvas }) => {
    await dialogAfterOpening(canvas);
    await settles();
    canvas.getByRole("button", { name: opener }).focus();
    await expect(canvas.getByRole("button", { name: opener })).not.toHaveFocus();
  },
  leavesFocusWhereItIs: async ({ canvas }) => {
    await closedByItsCloseButton(canvas);
    await settles();
    await expect(canvas.getByRole("button", { name: opener })).not.toHaveFocus();
  },
  returnsFocusToTheOpener: async ({ canvas }) => {
    await closedByItsCloseButton(canvas);
    await waitFor(() => expect(canvas.getByRole("button", { name: opener })).toHaveFocus());
  },
  letsThePageScroll: async ({ canvas }) => {
    await dialogAfterOpening(canvas);
    await settles();
    await expect(pageScrollLocked()).toBe(false);
  },
  locksThePageScroll: async ({ canvas }) => {
    await dialogAfterOpening(canvas);
    await waitFor(() => expect(pageScrollLocked()).toBe(true));
  },
  centered: async ({ canvas }) => {
    const dialog = await dialogAfterOpening(canvas);
    await expect(dialog).toHaveAttribute("data-centered");
    const { top, bottom } = dialog.getBoundingClientRect();
    await expect(Math.abs(top - (innerHeight - bottom))).toBeLessThan(2);
  },
  notCentered: async ({ canvas }) => {
    const dialog = await dialogAfterOpening(canvas);
    await expect(dialog).not.toHaveAttribute("data-centered");
  },
  fullScreen: async ({ canvas }) => {
    const dialog = await dialogAfterOpening(canvas);
    await expect(dialog).toHaveAttribute("data-full-screen");
    await expect(dialog.getBoundingClientRect().width).toBe(innerWidth);
  },
  notFullScreen: async ({ canvas }) => {
    const dialog = await dialogAfterOpening(canvas);
    await expect(dialog).not.toHaveAttribute("data-full-screen");
    await expect(dialog.getBoundingClientRect().width).toBeLessThan(innerWidth);
  },
  withItsOwnLook: async ({ canvas }) => {
    const dialog = await dialogAfterOpening(canvas);
    await expect(dialog.getBoundingClientRect().top).toBe(40);
    await expect(getComputedStyle(dialog).borderTopLeftRadius).not.toBe("0px");
    await expect(getComputedStyle(dialog).boxShadow).not.toBe("none");
  },
  sizedToItsContent: async ({ canvas }) => {
    const dialog = await dialogAfterOpening(canvas);
    await expect(dialog.getBoundingClientRect().width).toBeLessThan(innerWidth);
  },
  withAScaleTransition: async ({ canvas }) => {
    const dialog = await dialogAfterOpening(canvas);
    await expect(getComputedStyle(dialog).transitionDuration).toBe("0.15s");
  },
} satisfies Record<string, Play>;

export const scrolls = (part: "header" | "footer", stays: boolean): Play =>
  afterOpening(async (dialog) => {
    const element = dialog.querySelector(part);
    if (element === null) throw new Error(`the Modal drew no ${part}`);
    dialog.scrollTop = 200;
    await expect(dialog.scrollTop).toBe(200);
    const page = dialog.getBoundingClientRect();
    const { top, bottom } = element.getBoundingClientRect();
    await expect(top >= page.top - 1 && bottom <= page.bottom + 1).toBe(stays);
  });

async function callsItsTransitionHandlersOnce(
  handlers: TransitionHandlers,
  canvas: Canvas,
): Promise<void> {
  const dialog = await dialogAfterOpening(canvas);
  await waitFor(() => expect(handlers.onEnterTransitionEnd).toHaveBeenCalledOnce());
  await expect(handlers.onExitTransitionEnd).not.toHaveBeenCalled();
  await userEvent.click(closeButtonOf(dialog));
  await waitFor(() => expect(handlers.onExitTransitionEnd).toHaveBeenCalledOnce());
  await expect(dialog).not.toBeVisible();
  await expect(handlers.onEnterTransitionEnd).toHaveBeenCalledOnce();
}

export function modalLookStories() {
  const handlers: TransitionHandlers = { onEnterTransitionEnd: fn(), onExitTransitionEnd: fn() };
  return {
    Centered: { args: { centered: true }, play: modalPlays.centered },
    BelowTheTop: { args: { centered: false }, play: modalPlays.notCentered },
    FullScreen: { args: { fullScreen: true }, play: modalPlays.fullScreen },
    FullScreenBelowAWidth: { args: { fullScreenBelow: 4000 }, play: modalPlays.fullScreen },
    NotFullScreen: { args: { fullScreen: false }, play: modalPlays.notFullScreen },
    WithItsOwnLook: {
      args: {
        size: "lg",
        radius: "xs",
        padding: "lg",
        shadow: "xl",
        zIndex: 300,
        yOffset: 40,
        xOffset: 24,
      },
      play: modalPlays.withItsOwnLook,
    },
    SizedToItsContent: { args: { size: "auto" }, play: modalPlays.sizedToItsContent },
    WithAScaleTransition: {
      args: { transitionProps: { transition: "scale", duration: 150 } },
      play: modalPlays.withAScaleTransition,
    },
    CallsItsTransitionHandlersOnce: {
      args: handlers,
      play: ({ canvas }: { readonly canvas: Canvas }) =>
        callsItsTransitionHandlersOnce(handlers, canvas),
    },
  } as const;
}
