import { createEffect, onCleanup, untrack } from "solid-js";
import type { EditableController } from "#/src/create-editable.ts";
import { focusAfterExit, submitsOn } from "#/src/editable-focus-states.ts";

const focusable = 'button, input, select, textarea, a[href], [tabindex]:not([tabindex="-1"])';

export type EditableFocus = {
  readonly setRoot: (element: HTMLElement) => void;
  readonly setPreview: (element: HTMLElement) => void;
  readonly setField: (element: HTMLInputElement | HTMLTextAreaElement) => void;
  readonly rootBlurred: (event: FocusEvent) => void;
  readonly rootFocused: () => void;
  readonly rootPressed: (event: MouseEvent) => void;
  readonly previewBlurred: (event: FocusEvent) => void;
  /** Whether the preview has the focus back, so that this focus starts no edit. */
  readonly takeReturn: () => boolean;
};

function focusFirstIn(root: HTMLElement | undefined): void {
  for (const candidate of root?.querySelectorAll<HTMLElement>(focusable) ?? []) {
    candidate.focus();
    if (candidate.matches(":focus")) return;
  }
}

export function createEditableFocus(
  controller: () => EditableController,
  finalFocus: () => HTMLElement | null | undefined,
): EditableFocus {
  let root: HTMLElement | undefined;
  let preview: HTMLElement | undefined;
  let field: HTMLInputElement | HTMLTextAreaElement | undefined;
  let editsInTheField = false;
  let leftByBlur = false;
  let returns = false;

  const focusPreview = () => {
    returns = true;
    preview?.focus();
    if (document.hasFocus()) returns = false;
  };
  const focusBack = () =>
    untrack(() => {
      const { activationMode, disabled, readOnly } = controller();
      const target = finalFocus();
      const locked = disabled() || readOnly();
      const goesTo = focusAfterExit(target !== null && target !== undefined, {
        activationMode: activationMode(),
        locked,
      });
      if (goesTo === "final") target?.focus();
      else if (goesTo === "preview" && preview?.isConnected) focusPreview();
      else focusFirstIn(root);
    });

  createEffect(
    () => controller().editing(),
    (editing) => {
      if (editing === editsInTheField) return;
      editsInTheField = editing;
      if (editing) {
        field?.focus();
        if (untrack(() => controller().selectOnFocus())) field?.select();
      } else if (!leftByBlur) focusBack();
      leftByBlur = false;
    },
  );

  onCleanup(() => {
    editsInTheField = false;
  });

  return {
    setRoot: (element) => (root = element),
    setPreview: (element) => (preview = element),
    setField: (element) => (field = element),
    rootBlurred: ({ relatedTarget }) => {
      if (!editsInTheField || root?.contains(relatedTarget as Node | null)) return;
      const { editing, submit, submitMode } = controller();
      if (!untrack(() => editing() && submitsOn("blur", submitMode()))) return;
      leftByBlur = true;
      submit();
    },
    rootFocused: () => {
      leftByBlur = false;
    },
    rootPressed: (event) => {
      const pressed = event.target instanceof Element ? event.target.closest(focusable) : null;
      if (untrack(() => controller().editing()) && !root?.contains(pressed)) event.preventDefault();
    },
    previewBlurred: ({ currentTarget }) => {
      returns = document.activeElement === currentTarget;
    },
    takeReturn: () => {
      const returned = returns;
      returns = false;
      return returned;
    },
  };
}
