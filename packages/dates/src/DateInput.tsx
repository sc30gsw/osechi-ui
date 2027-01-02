import type { JSX } from "@solidjs/web";
import { Input, InputBase, Popover } from "@osechi/core";
import {
  answerEscape,
  callHandler,
  createLoaderBesideClear,
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  inputFamily,
  pickProps,
  stableClassesLike,
  withDefaults,
  withProps,
} from "@osechi/core/authoring";
import { children, createMemo, createRenderEffect, Show, untrack } from "solid-js";
import { DatePicker } from "#/src/DatePicker.tsx";
import { useDatesContext } from "#/src/dates-provider.tsx";
import { HiddenDatesInput } from "#/src/hidden-dates-input.tsx";
import { calendarSettings, type CalendarSettings } from "#/src/internal-calendar-settings.ts";
import { ClearSection } from "#/src/internal-clear-section.tsx";
import { dateInputOpening } from "#/src/internal-date-input-opening.ts";
import { createDateInputValue } from "#/src/internal-date-input-value.ts";
import { withDropdownRoom } from "#/src/internal-dropdown-room.ts";
import { dateLabel } from "#/src/internal-labels.ts";
import type {
  PickerInputController,
  RegisteredPickerInput,
} from "#/src/internal-picker-input-controller.ts";
import type { DatesInputSharedProps } from "#/src/internal-picker-input-shared.ts";
import { createOwnController } from "#/src/internal-picker-input.tsx";
import {
  daysParts,
  monthsParts,
  pickerClasses,
  yearsParts,
} from "#/src/internal-picker-classes.ts";
import type { PickerPreset } from "#/src/internal-picker-settings.ts";
import { dropdownStyles } from "#/src/internal-dropdown-styles.tsx";
import { PresetChosenContext } from "#/src/internal-preset-chosen.tsx";
import { attributesOfThePicker, presetsRootAs } from "#/src/internal-presets-root.ts";
import { LeavesTabOrderContext } from "#/src/internal-tab-index.tsx";
import { typedDate } from "#/src/internal-typed-date.ts";
import { toDateString } from "#/src/to-date-string.ts";
import { toDateTimeString } from "#/src/to-date-time-string.ts";
import type { DateStringValue, DateValue } from "#/src/types.ts";

const styles = { root: dropdownStyles.root, dropdownContent: dropdownStyles.dropdownContent };

const pickerParts = [...yearsParts, ...monthsParts, ...daysParts].filter((part) => part !== "root");

const parts = {
  ...stableClassesLike("DateInput", InputBase.classes),
  ...pickerClasses("DateInput", [...pickerParts, "presetsRoot", "dropdownContent"]),
};

type WrappedPart =
  | keyof typeof InputBase.classes
  | Exclude<(typeof pickerParts)[number], "root">
  | "presetsRoot";

export type DateInputProps = ElementProps<
  "input",
  typeof styles,
  Omit<CalendarSettings, "static" | "controller" | "size"> &
    DatesInputSharedProps & {
      /** Holds the dropdown, the date and the level outside, made by `createDateInput`. The input then ignores `date`, `defaultDate`, `onDateChange`, `level`, `defaultLevel`, `onLevelChange` and the `opened`, `defaultOpened` and `onChange` of `popoverProps`. */
      controller?: PickerInputController;
      /** The date. Giving it makes the input controlled: a typed or picked date then only calls `onChange`. */
      value?: DateValue;
      /** The date at first while `value` is not given. */
      defaultValue?: DateValue;
      /** Called with the date that a text names or a press picks, as `YYYY-MM-DD`, or `YYYY-MM-DD HH:mm:ss` with `withTime`, and with `null` when the input is emptied. */
      onChange?: (value: DateStringValue | null) => void;
      /** How the date is written in the input: format tokens, which the typed text is read by too, or a function that gets the date. With a function only `YYYY-MM-DD` and what the browser reads as a date are read, unless `dateParser` is given. */
      valueFormat?: string | ((date: DateStringValue) => string);
      /** Reads the typed text in place of `valueFormat`. `null` when it names no date. */
      dateParser?: (text: string) => DateValue | null;
      /** Keeps the time of a typed date and of a preset. For a `valueFormat` with a time. */
      withTime?: boolean;
      /** Writes the date in `valueFormat` in place of the typed text when the input loses focus. With `false` the text stays. */
      fixOnBlur?: boolean;
      /** Lets a press on the picked date empty the input, that of `clearable` unless given. An emptied text does so with either of them. */
      allowDeselect?: boolean;
      /** Dates to pick with one press, listed beside the calendar. */
      presets?: readonly PickerPreset[];
      /** Not taken: the text is the value. */
      children?: never;
      /** Not taken: it is a text input. */
      type?: never;
    },
  Exclude<WrappedPart, "root">
>;

const defaults = defaultsOf<DateInputProps>(
  "DateInput",
  inputFamily,
)({ size: "sm", valueFormat: "MMMM D, YYYY", fixOnBlur: true, clearSectionMode: "both" });

type CalendarKey = Exclude<keyof CalendarSettings, "controller" | "size" | "static">;

const isCalendarKey = (key: keyof CalendarSettings): key is CalendarKey =>
  key !== "controller" && key !== "size" && key !== "static";

const calendarKeys = calendarSettings.filter(isCalendarKey);

const own = [
  ...calendarKeys,
  "allowDeselect",
  "children",
  "clearButtonProps",
  "clearSectionMode",
  "clearable",
  "controller",
  "dateParser",
  "defaultValue",
  "fixOnBlur",
  "form",
  "name",
  "onChange",
  "popoverProps",
  "presets",
  "type",
  "value",
  "valueFormat",
  "withTime",
] as const satisfies readonly (keyof DateInputProps)[];

const keepFocusInTheInput = (event: MouseEvent) => {
  if (!(event.target instanceof HTMLSelectElement)) event.preventDefault();
};

/** An input to type a date in, with a calendar under it to pick one from. */
export function DateInput(rawProps: DateInputProps): JSX.Element {
  const props = withDefaults(defaults, rawProps);
  const { root, part } = createParts("DateInput", styles, props, {
    keep: own,
    wraps: [...Object.keys(InputBase.classes), ...pickerParts, "presetsRoot"],
  });
  const context = useDatesContext();
  const locale = () => context.getLocale(props.locale);
  const ownController = untrack(() =>
    createOwnController({ settings: props, ...dateInputOpening }),
  );
  const controller = createMemo(() => props.controller ?? ownController);
  const isOff = () => Boolean(props.disabled || props.readOnly);
  const isShown = () =>
    controller().isDropdownOpened() && !isOff() && !props.popoverProps?.disabled;
  const canEmpty = () => Boolean(props.allowDeselect || props.clearable);
  const { value, typed, take } = createDateInputValue(props, canEmpty, controller);
  const choosePreset = (value: DateValue) => {
    take({ kind: "choose", date: toDateTimeString(value) });
  };
  const registered: RegisteredPickerInput = {
    get valueDate() {
      return toDateString(value());
    },
    fallbackDate: null,
    get disabled() {
      return isOff();
    },
  };
  createRenderEffect(controller, (current) => current.registerPickerInput(registered));
  const text = () => {
    const date = value();
    const written =
      date === null ? "" : dateLabel(date, { format: props.valueFormat, locale: locale() });
    return typed() ?? written;
  };
  const read = (written: string) =>
    typedDate(written, {
      format: typeof props.valueFormat === "string" ? props.valueFormat : undefined,
      locale: locale(),
      withTime: Boolean(props.withTime),
      parser: props.dateParser,
      minDate: toDateString(props.minDate),
      maxDate: toDateString(props.maxDate),
    });
  let dropdown: HTMLDivElement | undefined;
  let input: HTMLInputElement | undefined;
  const leaves = (event: FocusEvent) => {
    const to = event.relatedTarget;
    if (to instanceof Node && (to === input || dropdown?.contains(to))) return;
    take({ kind: "blur" });
  };
  const showsClear = () =>
    Boolean(props.clearable && value()) && !isOff() && props.clearSectionMode !== "rightSection";
  const besideClear = createLoaderBesideClear(props, showsClear);
  const clearButton = () => (
    <Input.ClearButton
      size={props.size}
      miw={24}
      mih={24}
      unstyled={props.unstyled}
      {...props.clearButtonProps}
      onClick={(event: MouseEvent) => {
        const onClick = props.clearButtonProps?.onClick;
        take({ kind: "clear" });
        callHandler(onClick, event);
      }}
    />
  );
  const rightSection = children(() => props.rightSection);
  return (
    <Popover
      position="bottom-start"
      trapFocus={false}
      withRoles={false}
      unstyled={props.unstyled}
      {...props.popoverProps}
      middlewares={withDropdownRoom(props.popoverProps?.middlewares)}
      opened={controller().isDropdownOpened() && !isOff()}
      disabled={isOff() || props.popoverProps?.disabled}
      onChange={(opened) => {
        if (!opened) take({ kind: "dismiss" });
      }}
    >
      <Popover.Target>
        {(target) => (
          <InputBase
            data-dates-input=""
            autocomplete="off"
            {...root}
            {...besideClear.input}
            size={props.size}
            variant={props.variant}
            rightSection={
              <ClearSection
                mode={props.clearSectionMode}
                clears={showsClear()}
                loader={besideClear.loader()}
                button={clearButton()}
                rightSection={rightSection()}
              />
            }
            rightSectionWidth={props.rightSectionWidth ?? besideClear.width()}
            value={text()}
            ref={untrack(() => [
              target.ref,
              (element: HTMLInputElement) => {
                input = element;
              },
              props.ref,
            ])}
            onInput={(event) => {
              callHandler(props.onInput, event);
              const written = event.currentTarget.value;
              take({ kind: "type", text: written, date: read(written) });
            }}
            onFocus={(event) => {
              callHandler(props.onFocus, event);
              take({ kind: "open" });
            }}
            onClick={(event) => {
              callHandler(props.onClick, event);
              take({ kind: "open" });
            }}
            onBlur={(event) => {
              callHandler(props.onBlur, event);
              leaves(event);
            }}
            onKeyDown={(event) => {
              const closes = props.popoverProps?.closeOnEscape !== false;
              if (event.key === "Escape" && closes) {
                if (isShown()) answerEscape(event);
                take({ kind: "dismiss" });
              }
              callHandler(props.onKeyDown, event);
            }}
          />
        )}
      </Popover.Target>
      <Popover.Dropdown
        data-dates-dropdown=""
        ref={(element: HTMLDivElement) => {
          dropdown = element;
        }}
        onFocusOut={leaves}
        onMouseDown={keepFocusInTheInput}
      >
        <div {...part("dropdownContent")} data-with-presets={props.presets ? "" : undefined}>
          <LeavesTabOrderContext value={true}>
            <PresetChosenContext value={choosePreset}>
              <DatePicker
                {...pickProps(props, calendarKeys)}
                {...presetsRootAs("datePickerRoot", root)}
                attributes={attributesOfThePicker("datePickerRoot", props.attributes)}
                unstyled={props.unstyled}
                size={props.size}
                locale={locale()}
                controller={controller()}
                presets={props.presets}
                allowDeselect={props.allowDeselect ?? props.clearable}
                value={value()}
                onChange={(date) => take({ kind: "choose", date })}
              />
            </PresetChosenContext>
          </LeavesTabOrderContext>
        </div>
      </Popover.Dropdown>
      <Show when={props.name}>
        <HiddenDatesInput
          type="default"
          value={value()}
          name={props.name}
          form={props.form}
          withTime={props.withTime}
        />
      </Show>
    </Popover>
  );
}

DateInput.classes = parts;
DateInput.extend = extend<DateInputProps>;
DateInput.withProps = withProps(DateInput);

declare module "@osechi/core" {
  interface OsechiThemedComponents {
    DateInput: DateInputProps;
  }
}
