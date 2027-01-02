import type { ComponentProps, JSX } from "@solidjs/web";
import { createEffect, merge, omit, onCleanup, untrack } from "solid-js";
import { ifLoaded } from "#/src/if-loaded.ts";
import { defaultsWithoutLook, extend, withDefaults, withProps } from "#/src/parts.ts";

/** @public */
export type FileButtonProps<Multiple extends boolean = false> = {
  /** Called with the file the user picked, or with `null` when the pick was emptied. With `multiple` it is called with an array of files, empty when the pick was emptied. */
  onChange: (picked: Multiple extends true ? File[] : File | null) => void;
  /** Renders the control from `onClick`, which opens the browser's file dialog, and from every prop `FileButton` does not read. It does not run again when a signal it reads changes, so read signals in its JSX. */
  children: (payload: { onClick: () => void }) => JSX.Element;
  /** Lets the user pick more than one file. */
  multiple?: Multiple;
  /** The files the dialog offers, as the `accept` attribute of a file input, such as `image/png,image/jpeg`. */
  accept?: string;
  /** The name the files are sent under when a form holds the input. */
  name?: string;
  /** The `id` of the form the files are sent with, when it is not the one around the input. */
  form?: string;
  /** Receives a function that empties the input, so that a pick of the same file counts again. Call it when you drop the file you were given. */
  resetRef?: (reset: () => void) => void;
  /** Keeps `onClick` from opening the dialog. Give the control you render its own `disabled`. */
  disabled?: boolean;
  /** The camera a phone opens instead of the dialog: `user` for the one at the front, `environment` for the one at the back. */
  capture?: ComponentProps<"input">["capture"];
  /** The props of the hidden file input, but `type` and `value`. They win over the ones `FileButton` gives it, so an `onChange` here replaces its own. A `ref` runs beside its own. */
  inputProps?: Omit<JSX.InputHTMLAttributes<HTMLInputElement>, "type" | "value">;
  /** Receives the hidden file input. */
  ref?: ComponentProps<"input">["ref"];
};

const defaults = defaultsWithoutLook<FileButtonProps<boolean>>("FileButton")({
  disabled: false,
  multiple: false,
});

/** @public */
export function FileButton<Multiple extends boolean = false>(
  props: FileButtonProps<Multiple>,
): JSX.Element;
export function FileButton(rawProps: FileButtonProps<boolean>): JSX.Element {
  const props = withDefaults(defaults, rawProps);
  const held: { input: HTMLInputElement | undefined } = { input: undefined };
  onCleanup(() => {
    held.input = undefined;
  });
  createEffect(
    () => props.resetRef,
    (resetRef) => {
      resetRef?.(() => {
        if (held.input) held.input.value = "";
      });
    },
  );
  const payload = merge(
    {
      onClick: () => {
        if (held.input && !ifLoaded(() => props.disabled)) held.input.click();
      },
    },
    omit(
      props,
      "accept",
      "capture",
      "children",
      "disabled",
      "form",
      "inputProps",
      "multiple",
      "name",
      "onChange",
      "ref",
      "resetRef",
    ),
  );
  const control = () => {
    const render = props.children;
    return untrack(() => render(payload));
  };
  return (
    <>
      <input
        type="file"
        style={{ display: "none" }}
        accept={props.accept}
        multiple={props.multiple}
        name={props.name}
        form={props.form}
        capture={props.capture}
        onClick={(event) => event.stopPropagation()}
        onChange={({ currentTarget }) => {
          if (!held.input) return;
          const files = [...(currentTarget.files ?? [])];
          props.onChange(props.multiple ? files : (files[0] ?? null));
        }}
        {...props.inputProps}
        ref={[
          (input) => {
            held.input = input;
          },
          untrack(() => props.ref) ?? [],
        ]}
      />
      {control()}
    </>
  );
}

const generic: <Multiple extends boolean = false>(props: FileButtonProps<Multiple>) => JSX.Element =
  FileButton;
FileButton.extend = extend<FileButtonProps>;
FileButton.withProps = withProps(generic);
