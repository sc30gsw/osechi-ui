import {
  createEffect,
  createMemo,
  createSignal,
  createUniqueId,
  latest,
  onCleanup,
  untrack,
} from "solid-js";
import { isServer, type JSX, type ValidComponent } from "@solidjs/web";
import type { BoxMod } from "#/src/box-mod.ts";
import { type BelowWidth, createBelowWidth } from "#/src/create-below-width.ts";
import { callEach } from "#/src/call-each.ts";
import { createStackedCard } from "#/src/create-stacked-card.ts";
import { everyKeyOf } from "#/src/every-key.ts";
import { type Behaviour, createBehaviour, dialog } from "#/src/headless.ts";
import type { KeepMountedMode } from "#/src/keep-mounted.ts";
import {
  createLayerMotion,
  createOpenSinceMount,
  layerTransitionWith,
  whenSettled,
} from "#/src/create-layer-motion.ts";
import type { ModalPartTransitionProps, ModalTransitionProps } from "#/src/modal-motion.ts";
import { addOpenModal, escapeOpenModals } from "#/src/modal-escape.ts";
import type { ModalStackContextValue } from "#/src/modal-stack-context.ts";
import {
  callsOnClose,
  type ModalCloseReason,
  mountsContent as mountsContentOf,
} from "#/src/modal-states.ts";
import type { modalRootVariables } from "#/src/ModalRoot.variables.ts";
import type { OpenedProps } from "#/src/part-props.ts";
import type { PortalProps } from "#/src/portal.tsx";
import { risesOntoTheStack, settlesInPlace } from "#/src/layer-motion.ts";
import { tokens } from "#/src/tokens.stylex.ts";
import type { WithDefaults } from "#/src/defaults.ts";
import type { ScaleKey, ScaleValue, VariableProp } from "#/src/style-props.ts";
import { tellSwallowedPress } from "#/src/swallowed-press.ts";

export const modalParts = [
  "overlay",
  "content",
  "header",
  "title",
  "close",
  "body",
  "footer",
] as const;

export type ModalPart = (typeof modalParts)[number];

export type ModalRootOwnProps = OpenedProps & {
  /** Names the Modal in a `Modal.Stack`, where each name is used once. A Modal without one is in the stack too, under a name of its own. */
  stackId?: string;
  /** On unless `false`: Escape asks to close the Modal. One Escape asks every open Modal outside a `Modal.Stack` and the top Modal of each stack. It asks a Modal with `trapFocus` false only while focus is inside it. An Escape pressed on an element with `data-osechi-stop-propagation="true"` never does. */
  closeOnEscape?: boolean;
  /** On unless `false`: a press outside the Modal asks to close it. */
  closeOnClickOutside?: boolean;
  /** On unless `false`: focus stays inside the open Modal; `false` also lets Tab reach the page behind it and leaves the dialog not `aria-modal`. The overlay still takes the presses on that page. */
  trapFocus?: boolean;
  /** On unless `false`: closing the Modal returns focus to where it was before it opened. */
  returnFocus?: boolean;
  /** On unless `false`: the page behind the open Modal does not scroll; `false` also leaves the dialog not `aria-modal`, because the UI SDK ties the two together. The overlay still takes the presses on that page. A Modal with `trapFocus` false leaves the page scrollable whatever this is. */
  lockScroll?: boolean;
  /** Keeps the Modal's content mounted while it is closed. */
  keepMounted?: boolean;
  /** How a kept closed Modal is hidden: `activity` by its `hidden` attribute, `display-none` also by `display: none` in its style. */
  keepMountedMode?: KeepMountedMode;
  /** The content's width, `--modal-size`: a key of the `modal-size` scale (`md` unless given), `auto` to fit what it holds, a number of pixels or any CSS length. */
  size?: VariableProp<typeof modalRootVariables, "modal-size", ScaleValue<"modal-size"> | "auto">;
  /** The content's corners, `--modal-radius`: a key of the `radius` scale, a number of pixels or any CSS length; unless given, the theme's default radius, or with none the `3xl` radius up to 2rem, so a theme whose `3xl` is larger does not round the dialog further. */
  radius?: VariableProp<typeof modalRootVariables, "modal-radius">;
  /** The padding of the header, the body and the footer, `--mb-padding`: a key of the `spacing` scale, a number of pixels or any CSS length, 1.5 times the theme's `md` spacing unless given. Half of it is between the header and the body. */
  padding?: VariableProp<typeof modalRootVariables, "mb-padding">;
  /** The content's shadow, `--mb-shadow`: a key of the `shadow` scale or any CSS box-shadow; the `md` shadow unless given, or none with `fullScreen`. The header draws its share of the shadow's inner edge, so remove the shadow with `none` here, not with `box-shadow`. */
  shadow?: VariableProp<typeof modalRootVariables, "mb-shadow", ScaleKey<"shadow"> | (string & {})>;
  /** `--mb-z-index` on the root and `--overlay-z-index` on the overlay, 200 unless given. The content and the overlay are in the top layer, which stacks them over the page in the order they opened whatever their z-index, so it changes nothing a user sees. */
  zIndex?: VariableProp<typeof modalRootVariables, "mb-z-index", number | string>;
  /** Where the content sits. `true` puts it in the middle of the page, with `data-centered` on the root and the content, and `false` puts it `yOffset` below the top. Unless given, it sits at the bottom of a page narrower than 40rem, above an open on-screen keyboard, and in the middle of a wider one; giving `yOffset` alone puts it below the top. */
  centered?: boolean;
  /** The content fills the page with square corners, `data-full-screen` on the root and the content; `size`, `yOffset` and `xOffset` then do nothing. */
  fullScreen?: boolean;
  /** The width of the page under which the dialog is as with `fullScreen`: the name of a breakpoint of the theme, a number of pixels or any CSS length. The server knows no width, so it writes the dialog of a wide page. */
  fullScreenBelow?: BelowWidth;
  /** On unless `false`: the header stays in view while the body scrolls. */
  stickyHeader?: boolean;
  /** On unless `false`: the footer stays in view while the body scrolls. */
  stickyFooter?: boolean;
  /** The space above the content and the least below it, `--modal-y-offset`: a number of pixels or any CSS length. Giving it puts the content below the top, unless `centered` is `true`. Unless given, it is `5dvh`, which places the content only with `centered={false}` and otherwise only limits its height. */
  yOffset?: VariableProp<typeof modalRootVariables, "modal-y-offset">;
  /** The least space on each side of the content, `--modal-x-offset`: a number of pixels or any CSS length, `5vw` unless given. It is also the space below a content at the bottom of the page. */
  xOffset?: VariableProp<typeof modalRootVariables, "modal-x-offset">;
  /** A component around what the content holds, such as a scroll area. It is given the children and a `style` whose `max-height` is the most the content can show, so it scrolls in place of the content. */
  scrollAreaComponent?: ValidComponent;
  /** On unless `false`: the Modal renders in a `Portal`, out of the element it is written in, so a hidden element does not hide it and a form does not take its fields. The server writes nothing of a Modal in a portal, and the browser adds it once the page runs. `false` renders the Modal where it is written, also on the server. The open Modal is over the page either way. A Modal in a portal takes its colour scheme from the page, not from the element it is written in; give `portalProps` a `target` inside that element, or `false` here, to keep it. */
  withinPortal?: boolean;
  /** The props of the `Portal` that the Modal renders in while `withinPortal` is on. */
  portalProps?: Omit<PortalProps, "children">;
  /** How the content and the overlay enter and leave: the content takes the transition, and the overlay fades with its timing. Unless given, the content settles from 105% of its size in 250 milliseconds, or fades in with `fullScreen`, the overlay fades in 150, and both leave in 100. In a `Modal.Stack` a Modal that opens or closes beside others slides up by 50 pixels and down again instead, unless `transition` is given or it is `fullScreen`. The dialog stays on the page until its exit transition has run. */
  transitionProps?: ModalTransitionProps;
  /** Called once each time the Modal opens, after its enter transition has run; a Modal that mounts open runs none and calls nothing. */
  onEnterTransitionEnd?: () => void;
  /** Called once each time the Modal closes, after its exit transition has run and the dialog has left the page. */
  onExitTransitionEnd?: () => void;
};

const exitDuration = 100;

const contentTransition = {
  duration: 250,
  exitDuration,
  timingFunction: "cubic-bezier(0.25, 0.46, 0.45, 0.94)",
} as const;

const overlayTransition = {
  duration: 150,
  exitDuration,
  timingFunction: tokens["--osechi-ease-out"],
} as const;

const atOnce = { duration: 0, exitDuration: 0, enterDelay: 0, exitDelay: 0 } as const;

export const modalRootPropNames = everyKeyOf<ModalRootOwnProps>()([
  "opened",
  "onClose",
  "stackId",
  "closeOnEscape",
  "closeOnClickOutside",
  "trapFocus",
  "returnFocus",
  "lockScroll",
  "keepMounted",
  "keepMountedMode",
  "size",
  "radius",
  "padding",
  "shadow",
  "zIndex",
  "centered",
  "fullScreen",
  "fullScreenBelow",
  "stickyHeader",
  "stickyFooter",
  "yOffset",
  "xOffset",
  "scrollAreaComponent",
  "withinPortal",
  "portalProps",
  "transitionProps",
  "onEnterTransitionEnd",
  "onExitTransitionEnd",
]);

export const modalRootDefaults = {
  closeOnEscape: true,
  closeOnClickOutside: true,
  trapFocus: true,
  returnFocus: true,
  lockScroll: true,
  keepMounted: false,
  keepMountedMode: "activity",
  withinPortal: true,
  stickyHeader: true,
  stickyFooter: true,
} as const;

type SharedRootProp =
  | keyof OpenedProps
  | keyof typeof modalRootDefaults
  | "stackId"
  | "scrollAreaComponent"
  | "onEnterTransitionEnd"
  | "onExitTransitionEnd";

type ModalBaseInput = Readonly<
  WithDefaults<Pick<ModalRootOwnProps, SharedRootProp>, typeof modalRootDefaults> & {
    transitionProps?: LayerTransitionProps;
    id?: unknown;
  }
>;

type LayerTransitionProps = Omit<ModalTransitionProps, "transition"> & {
  readonly transition?: unknown;
};

type LayerTransitionDefaults = {
  readonly transition: unknown;
  readonly duration: number;
  readonly exitDuration: number;
  readonly timingFunction: string;
};

type Layout = Readonly<Record<string, string | boolean | undefined>>;

type ModalLook = {
  readonly content: (amongOthers: boolean) => LayerTransitionDefaults;
  readonly overlay: Omit<LayerTransitionDefaults, "transition">;
  readonly layoutMod: () => Layout;
  readonly scrollAreaStyle: () => JSX.CSSProperties;
};

type PartTransition = () => ModalPartTransitionProps | undefined;

type Motion = () => JSX.CSSProperties;

type Namer = {
  readonly current: () => string | undefined;
  readonly add: (given: () => unknown) => () => string;
};

export function createModalLook(
  props: Pick<ModalRootOwnProps, "centered" | "fullScreen" | "fullScreenBelow">,
): ModalLook {
  const below = createBelowWidth(() => props.fullScreenBelow);
  const fullScreen = () => props.fullScreen === true || below();
  return {
    content: (amongOthers) => ({
      ...contentTransition,
      transition: fullScreen() ? "fade" : amongOthers ? risesOntoTheStack : settlesInPlace,
    }),
    overlay: overlayTransition,
    layoutMod: () => ({ centered: props.centered, fullScreen: fullScreen() }),
    scrollAreaStyle: () => ({
      "max-height": fullScreen()
        ? "100dvh"
        : "calc(100dvh - var(--modal-y-offset, 5dvh) - var(--modal-space-below, var(--modal-y-offset, 5dvh)) - var(--keyboard-inset, 0px))",
    }),
  };
}

export type ModalBase = {
  readonly behaviour: Behaviour<typeof dialog>;
  readonly title: Namer;
  readonly body: Namer;
  readonly mountsContent: () => boolean;
  readonly hiddenByStyle: () => boolean;
  readonly returnFocus: () => boolean;
  readonly swipedAway: () => void;
  readonly setContent: (element: HTMLElement) => void;
  readonly setOverlay: (element: HTMLElement) => void;
  readonly contentInert: () => boolean;
  readonly contentStyle: () => JSX.CSSProperties;
  readonly stacked: boolean;
  readonly heldWidth: () => string | undefined;
  readonly initialFocus: () => HTMLElement | "auto";
  readonly scrollArea: () => ValidComponent | undefined;
  readonly scrollAreaStyle: () => JSX.CSSProperties;
  readonly overlayMod: () => BoxMod;
  readonly layoutMod: () => Layout;
  readonly contentMod: () => BoxMod;
  readonly stickyHeader: () => boolean;
  readonly stickyFooter: () => boolean;
  readonly motion: Motion;
  readonly createContentMotion: (given: PartTransition) => Motion;
  readonly createOverlayMotion: (given: PartTransition) => Motion;
};

const modalOf = (trapFocus: boolean, lockScroll: boolean): boolean | "trap-focus" =>
  trapFocus ? (lockScroll ? true : "trap-focus") : false;

const dialogContent = "[data-slot=dialog-content]";

function initialFocusIn(content: HTMLElement | undefined): HTMLElement | "auto" {
  const marked = content?.querySelectorAll<HTMLElement>("[data-autofocus]") ?? [];
  return [...marked].find((element) => element.closest(dialogContent) === content) ?? "auto";
}

function createNamer(firstId: () => string): Namer {
  let ids: readonly (() => string)[] = [];
  const [changed, setChanged] = createSignal(0, { ownedWrite: true });
  const change = (next: readonly (() => string)[]) => {
    ids = next;
    if (!isServer) setChanged((count) => count + 1);
  };
  return {
    current: () => {
      changed();
      return ids[0]?.();
    },
    add: (given) => {
      const laterId = createUniqueId();
      const fallback = ids.length === 0 ? firstId : () => laterId;
      const id = () => {
        const own = given();
        return typeof own === "string" ? own : fallback();
      };
      change([...ids, id]);
      if (!isServer) onCleanup(() => change(ids.filter((each) => each !== id)));
      return id;
    },
  };
}

export const openedIn = (props: Pick<OpenedProps, "opened">): boolean =>
  latest(() => props.opened) && props.opened;

export function createModalBase(
  props: ModalBaseInput,
  look: ModalLook,
  stack: ModalStackContextValue | null = null,
): ModalBase {
  const opened = () => openedIn(props);
  const modal = () => modalOf(props.trapFocus, props.lockScroll);
  const generatedId = createUniqueId();
  const card =
    stack === null
      ? undefined
      : createStackedCard(stack, {
          id: () => props.stackId ?? generatedId,
          opened,
          staysPut: () => look.layoutMod()["fullScreen"] === true,
        });
  const covered = () => card?.covered() === true;
  let content: HTMLElement | undefined;
  const closeAsked = (reason: ModalCloseReason) => {
    const closeOnEscape = untrack(() => props.closeOnEscape);
    if (callsOnClose(reason, closeOnEscape)) untrack(() => props.onClose)?.();
  };
  const holdsFocus = () => content?.matches(":focus-within") === true;
  createEffect(opened, (isOpened) => {
    if (!isOpened) return;
    return addOpenModal({
      takesEscape: () => untrack(() => !covered() && (modal() !== false || holdsFocus())),
      escaped: () => closeAsked("escape-key"),
    });
  });
  const openSinceMount = createOpenSinceMount(opened);
  const contentTransitionWith = (part?: ModalPartTransitionProps) =>
    layerTransitionWith(look.content(card?.amongOthers() === true), props.transitionProps, part);
  const behaviour = createBehaviour(dialog, () => ({
    open: opened(),
    modal: modal(),
    closeOnOutsidePress: props.closeOnClickOutside,
    onOpenChangeComplete: whenSettled(
      () => props.opened,
      (open) => {
        if (open) {
          props.onEnterTransitionEnd?.();
          props.transitionProps?.onEntered?.();
          return;
        }
        props.onExitTransitionEnd?.();
        props.transitionProps?.onExited?.();
      },
    ),
    onOpenChange: (open, details) => {
      if (open) return;
      details.cancel();
      const { reason, event } = details;
      if (reason === "escape-key") escapeOpenModals(event);
      else callEach([() => tellSwallowedPress(event), () => closeAsked(reason)]);
    },
  }));
  const shown = () => behaviour.present("content");
  card?.joins(shown);
  const mountsContent = createMemo(() => mountsContentOf(props.keepMounted, shown()));
  const idWith = (suffix: string) => () =>
    `${typeof props.id === "string" ? props.id : generatedId}-${suffix}`;
  return {
    behaviour,
    title: createNamer(idWith("title")),
    body: createNamer(idWith("body")),
    mountsContent,
    hiddenByStyle: () => props.keepMounted && props.keepMountedMode === "display-none" && !shown(),
    returnFocus: () => props.returnFocus,
    swipedAway: () => closeAsked("swipe"),
    setContent: (element) => {
      content = element;
      card?.setContent(element);
    },
    setOverlay: (element) => card?.setOverlay(element),
    contentInert: () => card?.inert() === true,
    contentStyle: () => card?.style() ?? {},
    stacked: card !== undefined,
    heldWidth: () => card?.heldWidth(),
    initialFocus: () => initialFocusIn(content),
    scrollArea: () => props.scrollAreaComponent,
    scrollAreaStyle: look.scrollAreaStyle,
    overlayMod: () => ({ hidden: card?.dims() === false }),
    layoutMod: look.layoutMod,
    contentMod: () => ({
      modalContent: true,
      stacked: card !== undefined,
      hidden: card?.hidden() === true,
      behind: card?.behind() === true,
      held: typeof card?.heldWidth() === "string",
      scrollArea: props.scrollAreaComponent !== undefined,
      ...look.layoutMod(),
    }),
    stickyHeader: () => props.stickyHeader,
    stickyFooter: () => props.stickyFooter,
    motion: createLayerMotion(contentTransitionWith, openSinceMount),
    createContentMotion: (given) => {
      const motion = createLayerMotion(() => contentTransitionWith(given()), openSinceMount);
      return () => {
        const own = given();
        return own === undefined ? {} : motion();
      };
    },
    createOverlayMotion: (given) =>
      createLayerMotion(
        () => ({
          ...layerTransitionWith(
            look.overlay,
            props.transitionProps,
            given() ?? (card?.dimFades() === false ? atOnce : undefined),
          ),
          transition: "fade",
        }),
        openSinceMount,
      ),
  };
}
