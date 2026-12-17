import {
  createContext,
  createEffect,
  createSignal,
  createUniqueId,
  onCleanup,
  untrack,
  useContext,
} from "solid-js";
import { isServer } from "@solidjs/web";
import type { BoxMod } from "#/src/box-mod.ts";
import { type Behaviour, createBehaviour, dialog } from "#/src/headless.ts";
import type { KeepMountedMode } from "#/src/keep-mounted.ts";
import { ModalStackContext } from "#/src/modal-stack-context.ts";
import type { modalRootVariables } from "#/src/ModalRoot.variables.ts";
import type { CarriedStyling, OpenedProps } from "#/src/parts.ts";
import type { ScaleKey, ScaleValue, VariableProp } from "#/src/style-props.ts";

export type ModalPart = "overlay" | "content" | "header" | "title" | "close" | "body";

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
  /** The content's width, `--modal-size`: a key of the `modal-size` scale (`md` unless given), `auto` to fit what it holds, a number of pixels or any CSS length. */
  size?: VariableProp<typeof modalRootVariables, "modal-size", ScaleValue<"modal-size"> | "auto">;
  /** The content's corners, `--modal-radius`: a key of the `radius` scale, a number of pixels or any CSS length; the theme's default radius unless given. */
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
};

type ModalBaseInput = {
  readonly opened: boolean;
  readonly onClose?: () => void;
  readonly stackId?: string;
  readonly closeOnEscape: boolean;
  readonly closeOnClickOutside: boolean;
  readonly trapFocus: boolean;
  readonly returnFocus: boolean;
  readonly lockScroll: boolean;
  readonly keepMounted: boolean;
  readonly keepMountedMode: KeepMountedMode;
  readonly centered?: boolean;
  readonly fullScreen?: boolean;
};

export type ModalBase = {
  readonly behaviour: Behaviour<typeof dialog>;
  readonly titleId: string;
  readonly labelledBy: () => string | undefined;
  readonly entitle: (id: () => string) => void;
  readonly mountsContent: () => boolean;
  readonly hiddenByStyle: () => boolean;
  readonly returnFocus: () => boolean;
  readonly overlayMod: () => BoxMod;
  readonly contentMod: () => BoxMod;
};

export type ModalContextValue = ModalBase & {
  readonly unstyled: () => boolean;
  readonly carried: <OwnPart extends string>(
    parts: CarriedStyling<OwnPart, ModalPart>["parts"],
  ) => CarriedStyling<OwnPart, ModalPart>;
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
    titleId: createUniqueId(),
    labelledBy: () => {
      retitled();
      return titles[0]?.();
    },
    entitle: (id) => {
      retitle([...titles, id]);
      if (!isServer) onCleanup(() => retitle(titles.filter((each) => each !== id)));
    },
    mountsContent: () => props.keepMounted || shown(),
    hiddenByStyle: () => props.keepMounted && props.keepMountedMode === "display-none" && !shown(),
    returnFocus: () => props.returnFocus,
    overlayMod: () => ({ through: modal() !== true, covered: covered() }),
    contentMod: () => ({
      modalContent: true,
      centered: props.centered,
      fullScreen: props.fullScreen,
    }),
  };
}
