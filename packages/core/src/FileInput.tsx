import * as stylex from "@stylexjs/stylex";
import { type ComponentProps, dynamic, type JSX, type ValidComponent } from "@solidjs/web";
import { children, type Component, createUniqueId, latest, Show } from "solid-js";
import { type ClearSectionMode, FieldRightSection } from "#/src/field-right-section.tsx";
import { callHandler } from "#/src/call-handler.ts";
import { FileButton, type FileButtonProps } from "#/src/file-button.tsx";
import { FileClearButton } from "#/src/file-clear-button.tsx";
import { FileInputControl } from "#/src/file-input-control.tsx";
import { FileInputIcon } from "#/src/internal-file-input-icon.tsx";
import type { FileInputValueProps } from "#/src/file-input-types.ts";
import { FileNames } from "#/src/file-names.tsx";
import { createHeldFiles, filesOf } from "#/src/held-files.ts";
import { madeInInput } from "#/src/input-context.ts";
import { createLoaderBesideClear } from "#/src/loader-beside-clear.ts";
import { InputBase } from "#/src/InputBase.tsx";
import type { InputClearButtonProps } from "#/src/InputClearButton.tsx";
import {
  inputFamily,
  inputFieldDefaults,
  type InputBaseOwnProps,
} from "#/src/input-field-props.ts";
import { InputPlaceholder } from "#/src/InputPlaceholder.tsx";
import type { InputFieldPart, InputWrapperPart } from "#/src/input-wrapper-context.ts";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import type { RootGiven } from "#/src/part-props.ts";
import { rendersSomething } from "#/src/renders-something.ts";
import { createShownValue } from "#/src/shown-value.ts";
import { stableClass, stableClassesLike } from "#/src/stable-class.ts";

const styles = stylex.create({
  root: {},
  placeholder: {
    display: "block",
  },
});

type Picked<Multiple extends boolean> = Multiple extends true ? File[] : File | null;

export type FileInputProps<Multiple extends boolean = boolean> = ElementProps<
  "button",
  typeof styles,
  Omit<InputBaseOwnProps, "inputSize" | "multiline" | "pointer" | "rightSection"> & {
    children?: never;
    type?: never;
    /** What the field is drawn as: a tag or a component that opens the file dialog when it is pressed. `button` unless given. */
    component?: ValidComponent;
    /** Draws the field from the props of the element `component` names, its content among them, and the element it returns takes its place. */
    renderRoot?: (root: RootGiven) => JSX.Element;
    /** The file shown, `null` for none, or with `multiple` an array of files. While it is given, the app keeps the files and `onChange` asks it for each change. */
    value?: Picked<Multiple>;
    /** What is shown at the start when no `value` is given. A reset of the form keeps the current files. */
    defaultValue?: Picked<Multiple>;
    /** Called with the file the user picked, or `null` when the field is cleared. With `multiple` it is called with an array, which takes the place of the files before. */
    onChange?: (value: Picked<Multiple>) => void;
    /** Lets the user pick more than one file. */
    multiple?: Multiple;
    /** The files the dialog offers, as the `accept` attribute of a file input, such as `image/png,image/jpeg`. */
    accept?: string;
    /** The name the files are sent under when a form holds the field. */
    name?: string;
    /** The `id` of the form the files are sent with, when it is not the one around the field. */
    form?: string;
    /** The camera a phone opens instead of the dialog: `user` for the one at the front, `environment` for the one at the back. */
    capture?: ComponentProps<"input">["capture"];
    /** Shown while no file is picked. */
    placeholder?: JSX.Element;
    /** Draws the files from `value`. The names, split by commas, unless given. */
    valueComponent?: Component<FileInputValueProps>;
    /** Shows a button that clears the field while it holds a file and can be changed. */
    clearable?: boolean;
    /** What stands at the end of the field. A paper clip unless given, whose place the clear button takes. A `readOnly` field and a `clearSectionMode` of `clear` have no clip, and `null` leaves the place empty. */
    rightSection?: JSX.Element;
    /** What the right section shows: `both` the clear button and `rightSection` side by side, or only one of the two. */
    clearSectionMode?: ClearSectionMode;
    /** The props of the clear button. An `aria-label` here replaces the English one. An `onClick` here runs first, and `preventDefault` in it keeps the files. */
    clearButtonProps?: Omit<InputClearButtonProps, "component" | "renderRoot">;
    /** Keeps the user from changing the files. The field still takes focus. */
    readOnly?: boolean;
    readonly?: never;
    /** The props of the hidden file input, but `type` and `value`. They win over the ones the field gives it, so an `onChange` here replaces its own. */
    fileInputProps?: FileButtonProps["inputProps"];
    /** Receives a function that empties the hidden file input and leaves the files the field shows. The field empties the input itself when its files go. */
    resetRef?: FileButtonProps["resetRef"];
  },
  InputWrapperPart | InputFieldPart
>;

const widthOfBoth = "calc(var(--input-height) * 2)";

const defaults = defaultsOf<FileInputProps>(
  "FileInput",
  inputFamily,
)({
  clearSectionMode: "both",
  clearable: false,
  component: "button",
  multiple: false,
  readOnly: false,
  size: inputFieldDefaults.size,
  withAria: inputFieldDefaults.withAria,
});

export function FileInput<Multiple extends boolean = false>(rawProps: FileInputProps<Multiple>) {
  const props = withDefaults(defaults, rawProps);
  const [held, setValue] = createShownValue<File | File[] | null>({
    value: () => props.value,
    defaultValue: () => props.defaultValue,
    finalValue: null,
    onChange: (next) =>
      (props.onChange as ((value: File | File[] | null) => void) | undefined)?.(next),
  });
  const value = () => latest(held);
  const files = () => filesOf(value());
  const input = createHeldFiles(files);
  const valueId = createUniqueId();
  let field: HTMLElement | undefined;
  let openDialog = () => {};
  const placeholder = children(() => props.placeholder);
  const rightSection = madeInInput({ size: () => props.size }, () =>
    children(() => props.rightSection),
  );
  const isClearable = () =>
    props.clearSectionMode !== "rightSection" &&
    props.clearable &&
    files().length > 0 &&
    !props.readOnly &&
    !props.disabled;
  const showsTheGiven = () =>
    props.clearSectionMode !== "clear" && rendersSomething(rightSection());
  const showsTheIcon = () => {
    if (props.clearSectionMode === "clear" || props.readOnly || isClearable()) return false;
    const given = rightSection();
    return given === undefined;
  };
  const besideClear = createLoaderBesideClear(props, () => Boolean(isClearable()));
  const { root, part } = createParts("FileInput", styles, props, {
    drawnByComponents: ["placeholder"],
    keep: [
      "accept",
      "capture",
      "clearButtonProps",
      "clearSectionMode",
      "clearable",
      "component",
      "defaultValue",
      "fileInputProps",
      "form",
      "inputContainer",
      "multiple",
      "name",
      "onChange",
      "placeholder",
      "readOnly",
      "readonly",
      "renderRoot",
      "resetRef",
      "rightSection",
      "value",
      "valueComponent",
    ],
    wraps: Object.keys(InputBase.classes),
  });
  const Value = dynamic(() => props.valueComponent);
  const clear = (event: MouseEvent) => {
    callHandler(props.clearButtonProps?.onClick, event);
    if (event.defaultPrevented) return;
    setValue(props.multiple ? [] : null);
    field?.focus();
  };
  const clearButton = () => (
    <FileClearButton given={props.clearButtonProps} onClick={clear} unstyled={props.unstyled} />
  );
  const inTheFileButton = (control: JSX.Element) => (
    <FileButton<boolean>
      accept={props.accept}
      capture={props.capture}
      disabled={props.readOnly || props.disabled}
      form={props.form}
      inputProps={{
        ...props.fileInputProps,
        disabled: props.fileInputProps?.disabled ?? props.disabled,
      }}
      multiple={props.multiple}
      name={props.name}
      onChange={(picked) => {
        setValue(picked);
        input.showAfterTheEvent();
      }}
      ref={input.ref}
      resetRef={props.resetRef}
    >
      {(dialog) => {
        openDialog = dialog.onClick;
        return props.inputContainer?.(control) ?? control;
      }}
    </FileButton>
  );
  return (
    <InputBase<"button">
      {...root}
      {...besideClear.input}
      {...besideClear.control}
      component={props.component as "button"}
      inputContainer={inTheFileButton}
      multiline
      pointer
      renderRoot={(control) => (
        <FileInputControl
          component={props.renderRoot ?? props.component}
          control={control}
          ref={(element) => {
            field = element;
          }}
          valueId={valueId}
          withAria={props.withAria}
        />
      )}
      rightSection={
        <FieldRightSection
          chevron={
            showsTheIcon() ? (
              <FileInputIcon disabled={props.disabled} unstyled={props.unstyled} />
            ) : undefined
          }
          clearable={isClearable()}
          clearButton={clearButton()}
          given={showsTheGiven() ? rightSection() : undefined}
          loader={besideClear.loader()}
          mode={props.clearSectionMode}
          unstyled={props.unstyled}
        />
      }
      rightSectionWidth={
        props.rightSectionWidth ??
        (isClearable() &&
        props.clearSectionMode === "both" &&
        (besideClear.isDrawn() || showsTheGiven())
          ? widthOfBoth
          : undefined)
      }
      size={props.size}
      variant={props.variant}
      onClick={(event) => {
        callHandler(props.onClick, event);
        if (!event.defaultPrevented) openDialog();
      }}
    >
      <span id={valueId}>
        <Show
          when={files().length > 0}
          fallback={
            <InputPlaceholder {...part("placeholder")} unstyled={props.unstyled}>
              {placeholder()}
            </InputPlaceholder>
          }
        >
          <Show
            when={props.valueComponent}
            fallback={<FileNames value={value()} unstyled={props.unstyled} />}
          >
            <Value value={value()} />
          </Show>
        </Show>
      </span>
    </InputBase>
  );
}

FileInput.classes = {
  ...stableClassesLike("FileInput", InputBase.classes),
  placeholder: stableClass("FileInput", "placeholder"),
};
FileInput.extend = extend<FileInputProps>;
const generic: <Multiple extends boolean = false>(props: FileInputProps<Multiple>) => JSX.Element =
  FileInput;
FileInput.withProps = withProps(generic);
