import {
  createContext,
  createEffect,
  createMemo,
  createSignal,
  createUniqueId,
  latest,
  onCleanup,
  untrack,
  useContext,
} from "solid-js";
import { isServer, type JSX, type ValidComponent } from "@solidjs/web";
import type { BoxMod } from "#/src/box-mod.ts";
import { isGiven } from "#/src/is-given.ts";
import { everyKeyOf } from "#/src/every-key.ts";
import { type Behaviour, createBehaviour, dialog } from "#/src/headless.ts";
import type { KeepMountedMode } from "#/src/keep-mounted.ts";
import {
  modalMotion,
  type ModalPartTransitionProps,
  type ModalTransitionProps,
} from "#/src/modal-motion.ts";
import { addOpenModal, escapeOpenModals } from "#/src/modal-escape.ts";
import { ModalStackContext } from "#/src/modal-stack-context.ts";
import {
  callsOnClose,
  type ModalCloseReason,
  mountsContent as mountsContentOf,
} from "#/src/modal-states.ts";
import type { modalRootVariables } from "#/src/ModalRoot.variables.ts";
import type { OpenedProps } from "#/src/part-props.ts";
import type { PortalProps } from "#/src/portal.tsx";
import type { WithDefaults } from "#/src/defaults.ts";
import type { Carrier } from "#/src/carried-styling.ts";
import type { ScaleKey, ScaleValue, VariableProp } from "#/src/style-props.ts";
import { tokens } from "#/src/tokens.stylex.ts";
import { createTransitionTiming } from "#/src/transition-timing.ts";

export const modalParts = ["overlay", "content", "header", "title", "close", "body"] as const;

export type ModalPart = (typeof modalParts)[number];

export type ModalRootOwnProps = OpenedProps & {
  /** Names the Modal in a `Modal.Stack`. Of the stack's open Modals only the one opened last draws its overlay. */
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
  /** The header's and the body's padding, `--mb-padding`: a key of the `spacing` scale (`md` unless given), a number of pixels or any CSS length. */
  padding?: VariableProp<typeof modalRootVariables, "mb-padding">;
  /** The content's shadow, `--mb-shadow`: a key of the `shadow` scale or any CSS box-shadow; the `md` shadow unless given. */
  shadow?: VariableProp<typeof modalRootVariables, "mb-shadow", ScaleKey<"shadow"> | (string & {})>;
  /** `--mb-z-index` on the root and `--overlay-z-index` on the overlay, 200 unless given. The content and the overlay are in the top layer, which stacks them over the page in the order they opened whatever their z-index, so it changes nothing a user sees. */
  zIndex?: VariableProp<typeof modalRootVariables, "mb-z-index", number | string>;
  /** Puts the content in the middle of the page, `data-centered` on the root and the content; otherwise it sits `yOffset` below the top. */
  centered?: boolean;
  /** The content fills the page with square corners, `data-full-screen` on the root and the content; `size`, `yOffset` and `xOffset` then do nothing. */
  fullScreen?: boolean;
  /** The space above the content and the least below it, `--modal-y-offset`: a number of pixels or any CSS length, `5dvh` unless given. */
  yOffset?: VariableProp<typeof modalRootVariables, "modal-y-offset">;
  /** The least space on each side of the content, `--modal-x-offset`: a number of pixels or any CSS length, `5vw` unless given. */
  xOffset?: VariableProp<typeof modalRootVariables, "modal-x-offset">;
  /** A component around what the content holds, such as a scroll area. It is given the children and a `style` whose `max-height` is the most the content can show, so it scrolls in place of the content. */
  scrollAreaComponent?: ValidComponent;
  /** On unless `false`: the Modal renders in a `Portal`, out of the element it is written in, so a hidden element does not hide it and a form does not take its fields. The server writes nothing of a Modal in a portal, and the browser adds it once the page runs. `false` renders the Modal where it is written, also on the server. The open Modal is over the page either way. A Modal in a portal takes its colour scheme from the page, not from the element it is written in; give `portalProps` a `target` inside that element, or `false` here, to keep it. */
  withinPortal?: boolean;
  /** The props of the `Portal` that the Modal renders in while `withinPortal` is on. */
  portalProps?: Omit<PortalProps, "children">;
  /** How the content and the overlay enter and leave, `{ duration: 200, transition: "fade-down" }` unless given: the content takes the transition, and the overlay fades with its timing. The dialog stays on the page until its exit transition has run. */
  transitionProps?: ModalTransitionProps;
  /** Called once each time the Modal opens, after its enter transition has run; a Modal that mounts open runs none and calls nothing. */
  onEnterTransitionEnd?: () => void;
  /** Called once each time the Modal closes, after its exit transition has run and the dialog has left the page. */
  onExitTransitionEnd?: () => void;
};

const defaultTransitionProps = {
  duration: 200,
  transition: "fade-down",
} as const satisfies ModalTransitionProps;

type ResolvedTransition = ModalTransitionProps & typeof defaultTransitionProps;

const givenOf = (transition: ModalTransitionProps | undefined) =>
  Object.fromEntries(Object.entries(transition ?? {}).filter(([, value]) => isGiven(value)));

const resolvedTransition = (
  root: ModalTransitionProps | undefined,
  part?: ModalPartTransitionProps,
): ResolvedTransition => ({ ...defaultTransitionProps, ...givenOf(root), ...givenOf(part) });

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
} as const;

type ModalBaseInput = Readonly<
  WithDefaults<ModalRootOwnProps, typeof modalRootDefaults> & { id?: unknown }
>;

type PartTransition = () => ModalPartTransitionProps | undefined;

type Motion = () => JSX.CSSProperties;

type Namer = {
  readonly current: () => string | undefined;
  readonly add: (given: () => unknown) => () => string;
};

export type ModalBase = {
  readonly behaviour: Behaviour<typeof dialog>;
  readonly title: Namer;
  readonly body: Namer;
  readonly mountsContent: () => boolean;
  readonly hiddenByStyle: () => boolean;
  readonly returnFocus: () => boolean;
  readonly setContent: (element: HTMLElement) => void;
  readonly initialFocus: () => HTMLElement | "auto";
  readonly scrollArea: () => ValidComponent | undefined;
  readonly scrollAreaMaxHeight: () => string;
  readonly overlayMod: () => BoxMod;
  readonly layoutMod: () => BoxMod;
  readonly contentMod: () => BoxMod;
  readonly motion: Motion;
  readonly createContentMotion: (given: PartTransition) => Motion;
  readonly createOverlayMotion: (given: PartTransition) => Motion;
};

export type ModalContextValue = ModalBase & {
  readonly carried: Carrier<ModalPart>;
};

export const ModalContext = createContext<ModalContextValue | null>(null);

export function useModal(part: string): ModalContextValue {
  const context = useContext(ModalContext);
  if (context === null) throw new Error(`${part} must be rendered inside Modal.Root.`);
  return context;
}

const modalOf = (trapFocus: boolean, lockScroll: boolean): boolean | "trap-focus" =>
  trapFocus ? (lockScroll ? true : "trap-focus") : false;

const contentBorders = "2px";

function keepsEscapeToItself(event: Event | undefined): boolean {
  const target = event?.target;
  return (
    target instanceof Element && target.getAttribute("data-osechi-stop-propagation") === "true"
  );
}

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

function createMotion(transition: () => ResolvedTransition): Motion {
  const timing = createTransitionTiming({
    get duration() {
      return transition().duration;
    },
    get exitDuration() {
      return transition().exitDuration;
    },
    get enterDelay() {
      return transition().enterDelay;
    },
    get exitDelay() {
      return transition().exitDelay;
    },
  });
  return () =>
    modalMotion(transition().transition, {
      enter: timing.durationOf(true),
      exit: timing.durationOf(false),
      enterDelay: timing.delayOf(true),
      exitDelay: timing.delayOf(false),
      timingFunction: transition().timingFunction ?? tokens["--osechi-ease-smooth"],
    });
}

export function createModalBase(props: ModalBaseInput): ModalBase {
  const opened = () => latest(() => props.opened) && props.opened;
  const modal = () => modalOf(props.trapFocus, props.lockScroll);
  const stack = useContext(ModalStackContext);
  const stacked = () => (stack === null ? undefined : props.stackId);
  createEffect(
    () => (opened() ? stacked() : undefined),
    (id) => {
      if (id === undefined) return;
      stack?.add(id);
      return () => stack?.remove(id);
    },
  );
  const covered = () => {
    const id = stacked();
    return id !== undefined && stack?.isCovered(id) === true;
  };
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
  const transition = () => resolvedTransition(props.transitionProps);
  const createPartMotion = (given: PartTransition) => {
    const motion = createMotion(() => resolvedTransition(props.transitionProps, given()));
    return () => {
      const own = given();
      return own === undefined ? {} : motion();
    };
  };
  const behaviour = createBehaviour(dialog, () => ({
    open: opened(),
    modal: modal(),
    closeOnOutsidePress: props.closeOnClickOutside,
    onOpenChangeComplete: (open) =>
      untrack(() => {
        if (open) {
          props.onEnterTransitionEnd?.();
          transition().onEntered?.();
          return;
        }
        props.onExitTransitionEnd?.();
        transition().onExited?.();
      }),
    onOpenChange: (open, details) => {
      if (open) return;
      details.cancel();
      if (details.reason !== "escape-key") closeAsked(details.reason);
      else if (!keepsEscapeToItself(details.event)) escapeOpenModals();
    },
  }));
  const shown = () => behaviour.present("content");
  const mountsContent = createMemo(() => mountsContentOf(props.keepMounted, shown()));
  const layoutMod = () => ({ centered: props.centered, fullScreen: props.fullScreen });
  const generatedId = createUniqueId();
  const idWith = (suffix: string) => () =>
    `${typeof props.id === "string" ? props.id : generatedId}-${suffix}`;
  return {
    behaviour,
    title: createNamer(idWith("title")),
    body: createNamer(idWith("body")),
    mountsContent,
    hiddenByStyle: () => props.keepMounted && props.keepMountedMode === "display-none" && !shown(),
    returnFocus: () => props.returnFocus,
    setContent: (element) => {
      content = element;
    },
    initialFocus: () => initialFocusIn(content),
    scrollArea: () => props.scrollAreaComponent,
    scrollAreaMaxHeight: () =>
      props.fullScreen
        ? `calc(100dvh - ${contentBorders})`
        : `calc(100dvh - 2 * var(--modal-y-offset, 5dvh) - ${contentBorders})`,
    overlayMod: () => ({ covered: covered() }),
    layoutMod,
    contentMod: () => ({ modalContent: true, hidden: covered(), ...layoutMod() }),
    motion: createMotion(transition),
    createContentMotion: createPartMotion,
    createOverlayMotion: (given) =>
      createPartMotion(() => {
        const stackId = stacked();
        return given() ?? (stackId === undefined ? undefined : atOnce);
      }),
  };
}
