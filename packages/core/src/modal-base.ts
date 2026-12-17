import {
  createContext,
  createEffect,
  createMemo,
  createSignal,
  onCleanup,
  untrack,
  useContext,
} from "solid-js";
import { isServer } from "@solidjs/web";
import type { BoxMod } from "#/src/box-mod.ts";
import { type Behaviour, createBehaviour, dialog } from "#/src/headless.ts";
import type { KeepMountedMode } from "#/src/keep-mounted.ts";
import { ModalStackContext } from "#/src/modal-stack-context.ts";
import type { Carrier, OpenedProps, WithDefaults } from "#/src/parts.ts";

export const modalParts = ["overlay", "content", "header", "title", "close", "body"] as const;

export type ModalPart = (typeof modalParts)[number];

export type ModalRootOwnProps = OpenedProps & {
  /** Names the Modal in a `Modal.Stack`. Of the stack's open Modals only the one opened last draws its overlay. */
  stackId?: string;
  /** On unless `false`: Escape asks to close the Modal. With `trapFocus` false, only while focus is inside it. */
  closeOnEscape?: boolean;
  /** On unless `false`: a press outside the Modal asks to close it. */
  closeOnClickOutside?: boolean;
  /** On unless `false`: focus stays inside the open Modal; `false` also leaves the page behind it usable and the dialog not `aria-modal`. */
  trapFocus?: boolean;
  /** On unless `false`: closing the Modal returns focus to where it was before it opened. */
  returnFocus?: boolean;
  /** On unless `false`: the page behind the open Modal does not scroll; `false` also leaves it clickable and the dialog not `aria-modal`, because the UI SDK ties the three together. A Modal with `trapFocus` false leaves the page scrollable whatever this is. */
  lockScroll?: boolean;
  /** Keeps the Modal's content mounted while it is closed. */
  keepMounted?: boolean;
  /** How a kept closed Modal is hidden: `activity` by its `hidden` attribute, `display-none` also by `display: none` in its style. */
  keepMountedMode?: KeepMountedMode;
};

const modalRootProps = {
  opened: true,
  onClose: true,
  stackId: true,
  closeOnEscape: true,
  closeOnClickOutside: true,
  trapFocus: true,
  returnFocus: true,
  lockScroll: true,
  keepMounted: true,
  keepMountedMode: true,
} satisfies Record<keyof ModalRootOwnProps, true>;

const isModalRootPropName = (name: string): name is keyof ModalRootOwnProps =>
  Object.hasOwn(modalRootProps, name);

export const modalRootPropNames = Object.keys(modalRootProps).filter(isModalRootPropName);

export const modalRootDefaults = {
  closeOnEscape: true,
  closeOnClickOutside: true,
  trapFocus: true,
  returnFocus: true,
  lockScroll: true,
  keepMounted: false,
  keepMountedMode: "activity",
} as const;

type ModalBaseInput = Readonly<WithDefaults<ModalRootOwnProps, typeof modalRootDefaults>>;

export type ModalBase = {
  readonly behaviour: Behaviour<typeof dialog>;
  readonly labelledBy: () => string | undefined;
  readonly entitle: (id: () => string) => void;
  readonly mountsContent: () => boolean;
  readonly hiddenByStyle: () => boolean;
  readonly returnFocus: () => boolean;
  readonly overlayMod: () => BoxMod;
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

export function createModalBase(props: ModalBaseInput): ModalBase {
  const modal = () => modalOf(props.trapFocus, props.lockScroll);
  const stack = useContext(ModalStackContext);
  const stacked = () => (stack === null ? undefined : props.stackId);
  createEffect(
    () => (props.opened ? stacked() : undefined),
    (id) => {
      if (id === undefined) return;
      stack?.add(id);
      return () => stack?.remove(id);
    },
  );
  const behaviour = createBehaviour(dialog, () => ({
    open: props.opened,
    modal: modal(),
    closeOnOutsidePress: props.closeOnClickOutside,
    onOpenChange: (open, details) => {
      if (open) return;
      details.cancel();
      if (details.reason === "escape-key" && !untrack(() => props.closeOnEscape)) return;
      untrack(() => props.onClose)?.();
    },
  }));
  const shown = () => behaviour.present("content");
  const mountsContent = createMemo(() => props.keepMounted || shown());
  const covered = () => {
    const id = stacked();
    return id !== undefined && stack?.isCovered(id) === true;
  };
  let titles: readonly (() => string)[] = [];
  const [retitled, setRetitled] = createSignal(0, { ownedWrite: true });
  const retitle = (next: readonly (() => string)[]) => {
    titles = next;
    if (!isServer) setRetitled((count) => count + 1);
  };
  return {
    behaviour,
    labelledBy: () => {
      retitled();
      return titles[0]?.();
    },
    entitle: (id) => {
      retitle([...titles, id]);
      if (!isServer) onCleanup(() => retitle(titles.filter((each) => each !== id)));
    },
    mountsContent,
    hiddenByStyle: () => props.keepMounted && props.keepMountedMode === "display-none" && !shown(),
    returnFocus: () => props.returnFocus,
    overlayMod: () => ({ through: modal() !== true, covered: covered() }),
  };
}
