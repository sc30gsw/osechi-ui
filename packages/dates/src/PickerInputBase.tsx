import type { JSX } from "@solidjs/web";
import { Button, Input, InputBase, Modal, Popover } from "@osechi/core";
import {
  callHandler,
  createLoaderBesideClear,
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  givenUnder,
  given,
  inputFamily,
  rendersSomething,
  stableClass,
  stableClassesLike,
  withDefaults,
  withProps,
} from "@osechi/core/authoring";
import { tokens } from "@osechi/core/authoring/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import { children, createEffect, Show, untrack } from "solid-js";
import { useDatesContext } from "#/src/dates-provider.tsx";
import { HiddenDatesInput } from "#/src/hidden-dates-input.tsx";
import { ClearSection } from "#/src/internal-clear-section.tsx";
import { withDropdownRoom } from "#/src/internal-dropdown-room.ts";
import { createNameFromLabelAndValue } from "#/src/internal-picker-input-name.ts";
import type { PickerInputSharedProps } from "#/src/internal-picker-input-shared.ts";
import { datesOf } from "#/src/internal-selected-dates.ts";
import { toDateString } from "#/src/to-date-string.ts";
import { toDateTimeString } from "#/src/to-date-time-string.ts";
import type { DatePickerType, DatePickerValue } from "#/src/types.ts";

const styles = stylex.create({
  root: {},
  input: {},
  dropdownContent: {
    boxSizing: "border-box",
    margin: "-0.25rem",
    marginInlineStart: { default: "-0.25rem", ":is([data-with-presets])": "-0.75rem" },
    maxHeight: `calc(var(--dates-dropdown-room, 100dvh) - 2 * ${tokens["--osechi-spacing-md"]} + 0.375rem)`,
    maxWidth: `calc(100dvw - 0.625rem - 2 * ${tokens["--osechi-spacing-md"]})`,
    overflow: "auto",
    padding: "0.25rem",
  },
  submitButton: { marginTop: tokens["--osechi-spacing-md"] },
});

type InputPart = Exclude<keyof typeof InputBase.classes, "root">;

export type PickerInputBaseProps = ElementProps<
  "button",
  typeof styles,
  PickerInputSharedProps & {
    /** Whether the dropdown is open. A disabled or read-only input shows none. */
    dropdownOpened: boolean;
    /** Called with the state that a press on the input, a press outside or Escape asks for. */
    onDropdownChange: (opened: boolean) => void;
    /** What the input shows of its value. Nothing shows the `placeholder`. */
    formattedValue?: string;
    /** How much is picked, for the hidden input. */
    type?: DatePickerType;
    /** The dates that the hidden input sends. */
    value?: DatePickerValue<DatePickerType>;
    /** Sends each date with its time. */
    withTime?: boolean;
    /** Called when the clear button is pressed. */
    onClear?: () => void;
    /** Whether there is a value to empty. */
    shouldClear?: boolean;
    /** Called when the button that takes the dates is pressed. The button is there in a modal, and only with this. */
    onDropdownSubmit?: () => void;
    /** Disables that button. */
    submitDisabled?: boolean;
    /** Brings the content closer to the start of the dropdown, for a list of presets there. */
    withPresets?: boolean;
    /** What the dropdown shows. */
    children?: JSX.Element;
  },
  InputPart
>;

const defaults = defaultsOf<PickerInputBaseProps>(
  "PickerInputBase",
  inputFamily,
)({ size: "sm", type: "default", dropdownType: "popover", clearSectionMode: "both" });

const own = [
  "children",
  "clearButtonProps",
  "clearSectionMode",
  "clearable",
  "dropdownOpened",
  "dropdownType",
  "form",
  "formattedValue",
  "modalProps",
  "name",
  "onClear",
  "onDropdownChange",
  "onDropdownClose",
  "onDropdownSubmit",
  "placeholder",
  "popoverProps",
  "readOnly",
  "shouldClear",
  "submitButtonLabel",
  "submitButtonProps",
  "submitDisabled",
  "type",
  "value",
  "withPresets",
  "withTime",
] as const satisfies readonly (keyof PickerInputBaseProps)[];

export function PickerInputBase(rawProps: PickerInputBaseProps): JSX.Element {
  const props = withDefaults(defaults, rawProps);
  const label = children(() => props.label);
  const { id, valueId, labelledBy } = createNameFromLabelAndValue(props, label);
  const { root, part } = createParts("PickerInputBase", styles, props, {
    keep: own,
    wraps: Object.keys(InputBase.classes),
  });
  const context = useDatesContext();
  const isOff = () => Boolean(props.disabled || props.readOnly);
  const isPopover = () => props.dropdownType === "popover";
  const modalId = () => props.modalProps?.id ?? `${id()}-modal`;
  const modalLabel = children(() => props.modalProps?.label);
  const nameOfTheModal = () => {
    const attributes = props.modalProps?.attributes?.content;
    const isNamed =
      rendersSomething(modalLabel()) || givenUnder(attributes, "aria-label") !== undefined;
    return isNamed ? {} : { "aria-labelledby": id() };
  };
  const isOpen = () => props.dropdownOpened && !isOff();
  const opensAModal = () => !isPopover() && !props.readOnly;
  const error = children(() => props.error);
  let input: HTMLButtonElement | undefined;
  let dropdown: HTMLDivElement | undefined;
  let isByKeyboard = false;
  createEffect(isOpen, (opened, before) => {
    if (opened) isByKeyboard = false;
    if (opened || !before) return;
    const { activeElement } = document;
    const isLost = activeElement === document.body || dropdown?.contains(activeElement);
    if (isByKeyboard && isLost) input?.focus({ preventScroll: true });
    untrack(() => props.onDropdownClose)?.();
  });
  const showsClear = () =>
    Boolean(props.clearable && props.shouldClear) &&
    !isOff() &&
    props.clearSectionMode !== "rightSection";
  const besideClear = createLoaderBesideClear(props, showsClear);
  const clearButton = () => (
    <Input.ClearButton
      size={props.size}
      miw={24}
      mih={24}
      unstyled={props.unstyled}
      {...props.clearButtonProps}
      onClick={(event: MouseEvent) => {
        props.onClear?.();
        callHandler(props.clearButtonProps?.onClick, event);
      }}
    />
  );
  const content = () => (
    <>
      {props.children}
      <Show when={!isPopover() && props.onDropdownSubmit}>
        {(submit) => (
          <Button
            fullWidth
            size={props.size}
            unstyled={props.unstyled}
            variant="default"
            {...part("submitButton", () => props.submitButtonProps)}
            disabled={props.submitDisabled || props.submitButtonProps?.disabled}
            onClick={(event: MouseEvent) => {
              callHandler(props.submitButtonProps?.onClick, event);
              submit()();
            }}
          >
            {context.getSubmitButtonLabel(props.submitButtonLabel)}
          </Button>
        )}
      </Show>
    </>
  );
  return (
    <Popover
      position="bottom-start"
      trapFocus
      unstyled={props.unstyled}
      {...props.popoverProps}
      middlewares={withDropdownRoom(props.popoverProps?.middlewares)}
      id={id()}
      opened={isOpen()}
      disabled={isOff() || !isPopover() || props.popoverProps?.disabled}
      withRoles={isPopover() && !props.readOnly && props.popoverProps?.withRoles !== false}
      onChange={(opened) => props.onDropdownChange(opened)}
    >
      <Popover.Target>
        {(target) => (
          <InputBase<"button">
            data-dates-input=""
            data-read-only={props.readOnly ? "" : undefined}
            {...target}
            aria-haspopup={opensAModal() ? "dialog" : target["aria-haspopup"]}
            aria-expanded={opensAModal() ? (isOpen() ? "true" : "false") : target["aria-expanded"]}
            aria-controls={
              opensAModal() && isOpen() ? `${modalId()}-body` : target["aria-controls"]
            }
            {...root}
            {...besideClear.input}
            {...besideClear.control}
            component="button"
            aria-labelledby={labelledBy()}
            id={id()}
            label={label()}
            multiline
            pointer={props.pointer !== false && !props.readOnly}
            size={props.size}
            variant={props.variant}
            disabled={props.disabled}
            error={error()}
            rightSection={
              <ClearSection
                mode={props.clearSectionMode}
                clears={showsClear()}
                loader={besideClear.loader()}
                button={clearButton()}
                rightSection={props.rightSection}
              />
            }
            rightSectionWidth={
              props.rightSectionWidth ??
              (besideClear.isDrawn() && props.clearSectionMode === "both"
                ? "calc(var(--input-height) * 2)"
                : undefined)
            }
            ref={untrack(() => [
              target.ref,
              (element: HTMLButtonElement) => {
                input = element;
              },
              props.ref,
            ])}
            type="button"
            onClick={(event) => {
              callHandler(props.onClick, event);
              if (!isOff()) props.onDropdownChange(!props.dropdownOpened);
            }}
          >
            <span id={valueId()}>
              <Show
                when={props.formattedValue}
                fallback={
                  <Input.Placeholder error={given(error())} unstyled={props.unstyled}>
                    {props.placeholder}
                  </Input.Placeholder>
                }
              >
                {props.formattedValue}
              </Show>
            </span>
          </InputBase>
        )}
      </Popover.Target>
      <Popover.Dropdown
        aria-modal={props.popoverProps?.trapFocus === false ? undefined : "true"}
        data-dates-dropdown=""
        ref={(element: HTMLDivElement) => {
          dropdown = element;
        }}
        onKeyDown={() => {
          isByKeyboard = true;
        }}
        onPointerDown={() => {
          isByKeyboard = false;
        }}
      >
        <div {...part("dropdownContent")} data-with-presets={props.withPresets ? "" : undefined}>
          {content()}
        </div>
      </Popover.Dropdown>
      <Show when={!isPopover() && !isOff()}>
        <Modal
          size="auto"
          unstyled={props.unstyled}
          withCloseButton={false}
          {...props.modalProps}
          id={modalId()}
          label={modalLabel()}
          attributes={{
            ...props.modalProps?.attributes,
            content: { ...nameOfTheModal(), ...props.modalProps?.attributes?.content },
          }}
          opened={isOpen()}
          onClose={() => {
            props.modalProps?.onClose?.();
            props.onDropdownChange(false);
          }}
        >
          {content()}
        </Modal>
      </Show>
      <Show when={props.name}>
        <HiddenDatesInput
          {...datesOf(props.type, props.value, props.withTime ? toDateTimeString : toDateString)}
          name={props.name}
          form={props.form}
          withTime={props.withTime}
        />
      </Show>
    </Popover>
  );
}

PickerInputBase.classes = {
  ...stableClassesLike("PickerInputBase", InputBase.classes),
  dropdownContent: stableClass("PickerInputBase", "dropdownContent"),
  submitButton: stableClass("PickerInputBase", "submitButton"),
};
PickerInputBase.extend = extend<PickerInputBaseProps>;
PickerInputBase.withProps = withProps(PickerInputBase);

declare module "@osechi/core" {
  interface OsechiThemedComponents {
    PickerInputBase: PickerInputBaseProps;
  }
}
