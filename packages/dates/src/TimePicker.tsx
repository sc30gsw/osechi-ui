import type { ComponentProps, JSX } from "@solidjs/web";
import {
  type CloseButtonProps,
  InputBase,
  InputClearButton,
  Popover,
  PopoverDropdown,
  type PopoverProps,
  type ScrollAreaProps,
} from "@osechi/core";
import {
  callHandler,
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  type InputBaseOwnProps,
  inputFamily,
  rendersSomething,
  stableClass,
  stableClassesLike,
  textId,
  useTheme,
  variablesResolver,
  withDefaults,
  withProps,
} from "@osechi/core/authoring";
import { focusRing } from "@osechi/core/authoring/focus-ring.stylex";
import { primaryColors } from "@osechi/core/authoring/primary-colors.stylex";
import { tokens } from "@osechi/core/authoring/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import { children, createSignal, createUniqueId, Show } from "solid-js";
import { ClearSection, type ClearSectionMode } from "#/src/internal-clear-section.tsx";
import { createTimeFields } from "#/src/internal-create-time-fields.ts";
import { DayPeriodInput } from "#/src/internal-day-period-input.tsx";
import { defaultAmPmLabels, type TimeOptions } from "#/src/internal-time-fields.ts";
import { digitsOfHours } from "#/src/internal-time.ts";
import { SpinInput } from "#/src/internal-spin-input.tsx";
import { timePickerVariables } from "#/src/TimePicker.variables.ts";
import { TimeLists, TimePresets, type TimeRanges } from "#/src/internal-time-picker-dropdown.tsx";
import type {
  TimePickerAmPmLabels,
  TimePickerFormat,
  TimePickerPasteSplit,
  TimePickerType,
} from "#/src/types.ts";
import type { TimePickerPresets } from "#/src/time-value.tsx";

const controlFontSize = `var(--control-font-size, ${tokens["--osechi-font-size-sm"]})`;

const control = {
  WebkitTapHighlightColor: "transparent",
  WebkitUserSelect: "none",
  alignItems: "center",
  appearance: "none",
  backgroundColor: {
    default: "transparent",
    ":hover": { default: null, "@media (hover: hover)": tokens["--osechi-color-default"] },
    ":active": tokens["--osechi-color-default"],
    "[data-active]": {
      default: primaryColors["6"],
      ":hover": { default: null, "@media (hover: hover)": primaryColors["7"] },
      ":active": primaryColors["7"],
    },
  },
  borderRadius: tokens["--osechi-radius-2xl"],
  borderWidth: 0,
  boxSizing: "border-box",
  color: { default: tokens["--osechi-color-text"], "[data-active]": primaryColors.contrast },
  cursor: tokens["--osechi-cursor-type"],
  display: "flex",
  flexShrink: 0,
  fontFamily: tokens["--osechi-font-family"],
  fontSize: controlFontSize,
  justifyContent: "center",
  lineHeight: 1.43,
  minHeight: "calc(1em * 18 / 7)",
  outlineColor: focusRing.color,
  outlineOffset: focusRing.outside,
  outlineStyle: { default: "none", ":focus-visible": "solid" },
  outlineWidth: focusRing.width,
  paddingBlock: "0.375rem",
  paddingInline: "0.5rem",
  textAlign: "center",
  touchAction: "manipulation",
  transform: { default: null, ":active": "scale(0.98)" },
  transitionDuration: "250ms",
  transitionProperty: {
    default: "transform",
    "@media (prefers-reduced-motion: reduce)": "none",
  },
  transitionTimingFunction: tokens["--osechi-ease-out"],
  userSelect: "none",
} as const;

const styles = stylex.create({
  root: {},
  fieldsRoot: { alignItems: "center", display: "flex", height: "100%", overflow: "hidden" },
  fieldsGroup: { alignItems: "center", display: "flex" },
  field: {
    appearance: "none",
    backgroundColor: {
      default: "transparent",
      ":focus": primaryColors["1"],
    },
    borderRadius: tokens["--osechi-radius-md"],
    borderWidth: 0,
    boxSizing: "border-box",
    caretColor: "transparent",
    color: { default: "inherit", ":focus": primaryColors["9"] },
    cursor: { default: null, ":disabled": "not-allowed" },
    fontFamily: "inherit",
    fontSize: "inherit",
    fontVariantNumeric: "tabular-nums",
    lineHeight: 1.5,
    outline: "none",
    paddingBlock: 0,
    paddingInline: "0.15em",
    textAlign: "center",
    textAlignLast: "center",
    width: { default: "calc(2ch + 0.3em)", "[data-am-pm]": "auto" },
    "::placeholder": { color: "inherit", opacity: 1 },
    "::selection": { backgroundColor: "transparent" },
  },
  dropdown: { padding: "0.25rem" },
  controlsListGroup: { display: "flex", gap: "0.25rem" },
  controlsList: { display: "flex", flexDirection: "column" },
  control: { ...control, minWidth: "3em", width: "max-content" },
  presetsRoot: { display: "flex", flexDirection: "column", rowGap: tokens["--osechi-spacing-sm"] },
  presetsGroup: {},
  presetsGroupLabel: {
    alignItems: "center",
    color: tokens["--osechi-color-muted"],
    display: "flex",
    fontSize: `calc(${controlFontSize} - 0.125rem)`,
    fontWeight: tokens["--osechi-font-weight-medium"],
    marginBottom: "0.25rem",
    paddingInlineStart: "0.4375rem",
    "::after": {
      backgroundColor: tokens["--osechi-color-border"],
      content: '""',
      flexGrow: 1,
      height: "0.0625rem",
      marginInlineStart: tokens["--osechi-spacing-xs"],
    },
  },
  presetControl: { ...control },
  scrollarea: {},
});

type DataAttributes = {
  readonly [Attribute in `data-${string}`]?: string | number | boolean | undefined;
};

type FieldProps = Omit<ComponentProps<"input">, "children" | "value" | `prop:${string}`> &
  DataAttributes;

type InputPart = Exclude<keyof typeof InputBase.classes, "root">;

export type TimePickerProps = ElementProps<
  "div",
  typeof styles,
  InputBaseOwnProps & {
    /** `duration` holds a length of time: the hours pass 24, `format` is not read and there is no dropdown. */
    type?: TimePickerType;
    /** The time, written `HH:mm`, or `HH:mm:ss` with `withSeconds`, and `""` for none. Giving it makes the picker controlled. */
    value?: string;
    /** The time at first while `value` is not given. */
    defaultValue?: string;
    /** Called with the time once every field has a value, and with `""` when a whole time loses one or the clear button is pressed. */
    onChange?: (value: string) => void;
    /** Shows a button that empties every field, while one has a value. */
    clearable?: boolean;
    /** What the right section shows: the clear button and `rightSection`, or only one of them. */
    clearSectionMode?: ClearSectionMode;
    /** The props of the clear button. */
    clearButtonProps?: CloseButtonProps & DataAttributes;
    /** The `name` of the hidden input that carries the time in a form. */
    name?: string;
    /** The `form` of the hidden input. */
    form?: string;
    /** The props of the hidden input, over what the component gives it, without `prop:` keys. */
    hiddenInputProps?: Omit<FieldProps, "type"> & { value?: string };
    /** The earliest time. An earlier one turns into it when the focus leaves the fields. */
    min?: string;
    /** The latest time. A later one turns into it when the focus leaves the fields. */
    max?: string;
    /** The 24-hour clock, or the 12-hour one with a field for the day period. */
    format?: TimePickerFormat;
    /** What the arrow keys add to the hours, and the step of their list. */
    hoursStep?: number;
    /** What the arrow keys add to the minutes, and the step of their list. */
    minutesStep?: number;
    /** What the arrow keys add to the seconds, and the step of their list. */
    secondsStep?: number;
    /** Adds a field for the seconds. */
    withSeconds?: boolean;
    /** The accessible name of the hours. The `label` names them unless given. */
    hoursInputLabel?: string;
    /** The accessible name of the minutes. */
    minutesInputLabel?: string;
    /** The accessible name of the seconds. */
    secondsInputLabel?: string;
    /** The accessible name of the day period. */
    amPmInputLabel?: string;
    /** What stands for the two halves of the day, `AM` and `PM` unless given. */
    amPmLabels?: TimePickerAmPmLabels;
    /** Opens a dropdown with the times to choose from while a field has the focus. */
    withDropdown?: boolean;
    /** The props of the `Popover` of the dropdown, over what the component gives it. */
    popoverProps?: Omit<PopoverProps, "children">;
    /** Called when the focus enters the fields, not when it moves between them. */
    onFocus?: (event: FocusEvent) => void;
    /** Called when the focus leaves the fields. */
    onBlur?: (event: FocusEvent) => void;
    /** The props of the hours field, without `prop:` keys. */
    hoursInputProps?: FieldProps;
    /** The props of the minutes field, without `prop:` keys. */
    minutesInputProps?: FieldProps;
    /** The props of the seconds field, without `prop:` keys. */
    secondsInputProps?: FieldProps;
    /** The props of the day period field, without `prop:` keys. */
    amPmSelectProps?: Omit<ComponentProps<"select">, "children" | "value" | `prop:${string}`> &
      DataAttributes;
    /** Keeps the time as it is, and the dropdown closed. */
    readOnly?: boolean;
    /** Reads a pasted text as a time, in place of the reading of `HH:mm` and `HH:mm:ss`. */
    pasteSplit?: TimePickerPasteSplit;
    /** Receives the input of the hours. */
    hoursRef?: (element: HTMLInputElement) => void;
    /** Receives the input of the minutes. */
    minutesRef?: (element: HTMLInputElement) => void;
    /** Receives the input of the seconds. */
    secondsRef?: (element: HTMLInputElement) => void;
    /** Receives the field of the day period: a `<select>`, or an `<input>` with `withDropdown`. */
    amPmRef?: (element: HTMLElement) => void;
    /** The times the dropdown offers in place of its lists. */
    presets?: TimePickerPresets;
    /** Closes the dropdown when one of the `presets` is chosen. */
    closeDropdownOnPresetSelect?: boolean;
    /** The height of the lists of the dropdown in pixels, and the most that the `presets` take. */
    maxDropdownContentHeight?: number;
    /** The props of each `ScrollArea` of the dropdown. */
    scrollAreaProps?: Omit<ScrollAreaProps, "children">;
    /** Lists the times from the last to the first. */
    reverseTimeControlsList?: boolean;
    /** Shown while the hours are empty. */
    hoursPlaceholder?: string;
    /** Shown while the minutes are empty. */
    minutesPlaceholder?: string;
    /** Shown while the seconds are empty. */
    secondsPlaceholder?: string;
    /** The fewest digits the hours of a `duration` leave room for. */
    minHoursDigits?: number;
    /** Not taken: the fields are the content. */
    children?: never;
  },
  InputPart
>;

const defaults = defaultsOf<TimePickerProps>(
  "TimePicker",
  inputFamily,
)({
  type: "time",
  format: "24h",
  hoursStep: 1,
  minutesStep: 1,
  secondsStep: 1,
  clearSectionMode: "both",
  maxDropdownContentHeight: 200,
  hoursPlaceholder: "--",
  minutesPlaceholder: "--",
  secondsPlaceholder: "--",
  minHoursDigits: 2,
});

function isInside(event: FocusEvent & { currentTarget: HTMLElement }): boolean {
  return event.relatedTarget instanceof Node && event.currentTarget.contains(event.relatedTarget);
}

export function TimePicker(rawProps: TimePickerProps): JSX.Element {
  const props = withDefaults(defaults, rawProps);
  const { root, part } = createParts(timePickerVariables, styles, props, {
    variables: { "control-font-size": "size" },
    fallback: { role: () => "group" as const, "aria-labelledby": () => namedBy() },
    keep: [
      "amPmInputLabel",
      "amPmLabels",
      "amPmRef",
      "amPmSelectProps",
      "children",
      "clearButtonProps",
      "clearSectionMode",
      "clearable",
      "closeDropdownOnPresetSelect",
      "defaultValue",
      "form",
      "format",
      "hiddenInputProps",
      "hoursInputLabel",
      "hoursInputProps",
      "hoursPlaceholder",
      "hoursRef",
      "hoursStep",
      "max",
      "maxDropdownContentHeight",
      "min",
      "minHoursDigits",
      "minutesInputLabel",
      "minutesInputProps",
      "minutesPlaceholder",
      "minutesRef",
      "minutesStep",
      "name",
      "onBlur",
      "onChange",
      "onFocus",
      "pasteSplit",
      "popoverProps",
      "presets",
      "readOnly",
      "reverseTimeControlsList",
      "scrollAreaProps",
      "secondsInputLabel",
      "secondsInputProps",
      "secondsPlaceholder",
      "secondsRef",
      "secondsStep",
      "type",
      "value",
      "withDropdown",
      "withSeconds",
    ],
    wraps: Object.keys(InputBase.classes),
  });
  const theme = useTheme();
  const generatedId = createUniqueId();
  const label = children(() => props.label);
  const id = () => textId(props.id) ?? generatedId;
  const namedBy = () => {
    const isNamed = props["aria-label"] !== undefined || props.withAria === false;
    const showsLabel = props.inputWrapperOrder?.includes("label") ?? true;
    if (isNamed || !showsLabel || !rendersSomething(label())) return undefined;
    return textId(props.labelProps?.id) ?? `${textId(props.wrapperProps?.id) ?? id()}-label`;
  };
  const hoursId = () => props.hoursInputProps?.id || `${id()}-hours`;
  const [isOpen, setIsOpen] = createSignal(false);
  const isDuration = () => props.type === "duration";
  const isTwelveHours = () => !isDuration() && props.format === "12h";
  const format = () => (isTwelveHours() ? "12h" : "24h");
  const labels = () => props.amPmLabels ?? defaultAmPmLabels;
  const withSeconds = () => Boolean(props.withSeconds);
  const options = (): TimeOptions => ({
    format: format(),
    amPmLabels: labels(),
    withSeconds: withSeconds(),
    isDuration: isDuration(),
    min: props.min,
    max: props.max,
    pasteSplit: props.pasteSplit,
  });
  const time = createTimeFields(props, options);
  const isFixed = () => Boolean(props.disabled || props.readOnly);
  const lastHour = () => (isTwelveHours() ? 12 : 23);
  const ranges = (): TimeRanges => ({
    hours: {
      min: isTwelveHours() ? 1 : 0,
      max: isDuration() ? Infinity : lastHour(),
      step: props.hoursStep,
    },
    minutes: { min: 0, max: 59, step: props.minutesStep },
    seconds: { min: 0, max: 59, step: props.secondsStep },
  });
  const listedRanges = (): TimeRanges => {
    const { hours, ...others } = ranges();
    return { ...others, hours: { ...hours, max: lastHour() } };
  };
  const hoursPlaceholder = () =>
    isDuration() && props.hoursPlaceholder === "--"
      ? "-".repeat(Math.max(0, props.minHoursDigits))
      : props.hoursPlaceholder;
  const hoursWidth = () => {
    const digits = digitsOfHours(time.fields().hours, props.minHoursDigits);
    return isDuration() ? { width: `calc(${digits}ch + 0.3em)` } : undefined;
  };
  const enter = (event: FocusEvent & { currentTarget: HTMLElement }) => {
    if (!isInside(event)) callHandler(props.onFocus, event);
  };
  const leave = (event: FocusEvent & { currentTarget: HTMLElement }) => {
    if (isInside(event)) return;
    if (!props.readOnly) time.leave();
    callHandler(props.onBlur, event);
  };
  const choosePreset = (preset: string) => {
    time.choose(preset);
    if (!props.closeDropdownOnPresetSelect) return;
    setIsOpen(false);
    props.popoverProps?.onChange?.(false);
  };
  const shared = {
    part,
    get unstyled() {
      return props.unstyled;
    },
    get maxHeight() {
      return props.maxDropdownContentHeight;
    },
    get scrollAreaProps() {
      return props.scrollAreaProps;
    },
  };
  const fontSize = variablesResolver(
    timePickerVariables,
    { "control-font-size": "size" },
    props,
    theme,
    undefined,
    undefined,
  );
  const clearButton = () => (
    <InputClearButton
      size={props.size}
      {...props.clearButtonProps}
      onMouseDown={(event: MouseEvent) => {
        event.preventDefault();
        callHandler(props.clearButtonProps?.onMouseDown, event);
      }}
      onClick={(event: MouseEvent) => {
        time.clear();
        callHandler(props.clearButtonProps?.onClick, event);
      }}
    />
  );
  return (
    <Popover
      opened={isOpen()}
      transitionProps={{ duration: 0 }}
      position="bottom-start"
      withRoles={false}
      disabled={isFixed() || !props.withDropdown || isDuration()}
      unstyled={props.unstyled}
      {...props.popoverProps}
    >
      <Popover.Target>
        {(target) => (
          <InputBase<"div">
            {...target}
            {...root}
            component="div"
            id={id()}
            label={label()}
            size={props.size}
            variant={props.variant}
            disabled={props.disabled}
            labelProps={{ for: hoursId(), ...props.labelProps }}
            rightSection={
              <ClearSection
                mode={props.clearSectionMode}
                clears={Boolean(props.clearable) && !isFixed() && time.isHoldingAny()}
                button={clearButton()}
                rightSection={props.rightSection}
              />
            }
            ref={[target.ref, props.ref]}
            onClick={(event) => {
              callHandler(props.onClick, event);
              time.focus("hours");
              if (!props.disabled) setIsOpen(true);
            }}
            onMouseDown={(event) => {
              event.preventDefault();
              callHandler(props.onMouseDown, event);
            }}
            onFocusIn={(event) => {
              setIsOpen(true);
              callHandler(props.onFocusIn, event);
            }}
            onFocusOut={(event) => {
              if (!isInside(event)) setIsOpen(false);
              callHandler(props.onFocusOut, event);
            }}
          >
            <div {...part("fieldsRoot")}>
              <div dir="ltr" {...part("fieldsGroup")} onFocusIn={enter} onFocusOut={leave}>
                <SpinInput
                  {...ranges().hours}
                  part={part}
                  given={props.hoursInputProps}
                  width={hoursWidth()}
                  id={hoursId()}
                  label={props.hoursInputLabel}
                  placeholder={hoursPlaceholder()}
                  value={time.fields().hours}
                  separator=":"
                  allowTemporaryZero={isTwelveHours()}
                  disableAutoAdvance={isDuration()}
                  readOnly={props.readOnly}
                  disabled={props.disabled}
                  ref={[time.adopt("hours"), props.hoursRef]}
                  onValue={(value) => time.set("hours", value)}
                  onNext={() => time.focus("minutes")}
                  onPasted={time.paste}
                  onLeft={time.leaveTheHours}
                />
                <span>:</span>
                <SpinInput
                  {...ranges().minutes}
                  part={part}
                  given={props.minutesInputProps}
                  label={props.minutesInputLabel}
                  placeholder={props.minutesPlaceholder}
                  value={time.fields().minutes}
                  separator=":"
                  tabindex={-1}
                  readOnly={props.readOnly}
                  disabled={props.disabled}
                  ref={[time.adopt("minutes"), props.minutesRef]}
                  onValue={(value) => time.set("minutes", value)}
                  onPrevious={() => time.focus("hours")}
                  onNext={() => time.focus(props.withSeconds ? "seconds" : "amPm")}
                  onPasted={time.paste}
                />
                <Show when={props.withSeconds}>
                  <span>:</span>
                  <SpinInput
                    {...ranges().seconds}
                    part={part}
                    given={props.secondsInputProps}
                    label={props.secondsInputLabel}
                    placeholder={props.secondsPlaceholder}
                    value={time.fields().seconds}
                    tabindex={-1}
                    readOnly={props.readOnly}
                    disabled={props.disabled}
                    ref={[time.adopt("seconds"), props.secondsRef]}
                    onValue={(value) => time.set("seconds", value)}
                    onPrevious={() => time.focus("minutes")}
                    onNext={() => time.focus("amPm")}
                    onPasted={time.paste}
                  />
                </Show>
                <Show when={isTwelveHours()}>
                  <DayPeriodInput
                    part={part}
                    given={props.amPmSelectProps}
                    label={props.amPmInputLabel}
                    labels={labels()}
                    value={time.fields().amPm}
                    isTyped={Boolean(props.withDropdown)}
                    readOnly={props.readOnly}
                    disabled={props.disabled}
                    ref={[time.adopt("amPm"), props.amPmRef]}
                    onValue={(value) => time.set("amPm", value)}
                    onPrevious={() => time.focus(props.withSeconds ? "seconds" : "minutes")}
                    onPasted={time.paste}
                  />
                </Show>
              </div>
            </div>
            <input
              type="hidden"
              name={props.name}
              form={props.form}
              value={time.text()}
              {...props.hiddenInputProps}
            />
          </InputBase>
        )}
      </Popover.Target>
      <PopoverDropdown
        {...part("dropdown", () => ({
          class: [...fontSize.resolved().classes],
          style: fontSize.resolved().properties,
          onMouseDown: (event: MouseEvent) => event.preventDefault(),
        }))}
      >
        <Show
          when={props.presets}
          fallback={
            <TimeLists
              shared={shared}
              fields={time.fields()}
              ranges={listedRanges()}
              labels={{
                hours: props.hoursInputLabel,
                minutes: props.minutesInputLabel,
                seconds: props.secondsInputLabel,
                amPm: props.amPmInputLabel,
              }}
              amPmLabels={isTwelveHours() ? labels() : undefined}
              withSeconds={withSeconds()}
              isReversed={props.reverseTimeControlsList}
              onChoose={(field, value) => {
                time.set(field, value);
                time.focus(field);
              }}
            />
          }
        >
          {(presets) => (
            <TimePresets
              shared={shared}
              presets={presets()}
              value={time.text()}
              format={format()}
              amPmLabels={labels()}
              withSeconds={withSeconds()}
              onChoose={choosePreset}
            />
          )}
        </Show>
      </PopoverDropdown>
    </Popover>
  );
}

TimePicker.classes = {
  ...stableClassesLike("TimePicker", InputBase.classes),
  fieldsRoot: stableClass("TimePicker", "fieldsRoot"),
  fieldsGroup: stableClass("TimePicker", "fieldsGroup"),
  field: stableClass("TimePicker", "field"),
  controlsList: stableClass("TimePicker", "controlsList"),
  controlsListGroup: stableClass("TimePicker", "controlsListGroup"),
  control: stableClass("TimePicker", "control"),
  dropdown: stableClass("TimePicker", "dropdown"),
  presetsRoot: stableClass("TimePicker", "presetsRoot"),
  presetsGroup: stableClass("TimePicker", "presetsGroup"),
  presetsGroupLabel: stableClass("TimePicker", "presetsGroupLabel"),
  presetControl: stableClass("TimePicker", "presetControl"),
  scrollarea: stableClass("TimePicker", "scrollarea"),
};
TimePicker.extend = extend<TimePickerProps>;
TimePicker.withProps = withProps(TimePicker);

declare module "@osechi/core" {
  interface OsechiThemedComponents {
    TimePicker: TimePickerProps;
  }
}
