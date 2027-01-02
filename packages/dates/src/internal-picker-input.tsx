import type { JSX, ValidComponent } from "@solidjs/web";
import { dynamic } from "@solidjs/web";
import { inOnePress, pickProps, stableClassesLike, ToldAsAWhole } from "@osechi/core/authoring";
import { createMemo, createRenderEffect, merge, omit, untrack } from "solid-js";
import {
  createPickerInput,
  type PickerInputController,
  type RegisteredPickerInput,
} from "#/src/internal-picker-input-controller.ts";
import { useDatesContext } from "#/src/dates-provider.tsx";
import { getDefaultClampedDate } from "#/src/get-default-clamped-date.ts";
import { getFormattedDate } from "#/src/get-formatted-date.ts";
import { clampLevel } from "#/src/internal-calendar-levels.ts";
import { calendarSettings } from "#/src/internal-calendar-settings.ts";
import { createHeldDates } from "#/src/internal-held-dates.ts";
import { agentOfDates, type PickedPeriod } from "#/src/internal-picker-agent.ts";
import type { SettingsOfAPicker } from "#/src/internal-picker.tsx";
import { createPickerInputValue } from "#/src/internal-picker-input-value.ts";
import {
  pickerSettings,
  type PickerSettings,
  quarterSettings,
  weekSettings,
} from "#/src/internal-picker-settings.ts";
import { datesOf } from "#/src/internal-selected-dates.ts";
import type { PickerInputSharedProps } from "#/src/internal-picker-input-shared.ts";
import { PickerInputBase, type PickerInputBaseProps } from "#/src/PickerInputBase.tsx";
import { toDateString } from "#/src/to-date-string.ts";
import type { CalendarLevel, DateFormatter, DatePickerType, DatePickerValue } from "#/src/types.ts";

export type PickerInputSettings = PickerInputSharedProps & {
  /** Holds the dropdown, the date and the level outside. The input then ignores `date`, `defaultDate`, `onDateChange`, `level`, `defaultLevel`, `onLevelChange` and the `opened`, `defaultOpened` and `onChange` of `popoverProps`. */
  controller?: PickerInputController;
  /** The format of each date in the input, in format tokens. */
  valueFormat?: string;
  /** Writes the value of the input, in place of `valueFormat`. */
  valueFormatter?: DateFormatter;
  /** What stands between the two dates of a range, that of the `DatesProvider` unless given. */
  labelSeparator?: string;
  /** Closes the dropdown once a date, or both ends of a range, are picked. Several dates keep it open. */
  closeOnChange?: boolean;
  /** Takes the dates of a modal only when its button is pressed. With `false` each press takes them. */
  applyOnSubmit?: boolean;
  /** Puts several dates in order before `onChange` is called. */
  sortDates?: boolean;
};

export const pickerInputDefaults = {
  type: "default",
  size: "sm",
  dropdownType: "popover",
  closeOnChange: true,
  applyOnSubmit: true,
  sortDates: true,
} as const;

const inputSettings = [
  "applyOnSubmit",
  "closeOnChange",
  "labelSeparator",
  "sortDates",
  "valueFormat",
  "valueFormatter",
] as const satisfies readonly (keyof PickerInputSettings)[];

const pickerKeys = [
  ...calendarSettings,
  ...pickerSettings,
  ...quarterSettings,
  ...weekSettings,
] as const;

const keptKeys = [...pickerKeys, ...inputSettings, "children"] as const;

type KeptByAnInput = Exclude<(typeof keptKeys)[number], "size">;

export function keptOffTheInput<Props extends object>(): readonly Extract<
  keyof Props,
  KeptByAnInput
>[] {
  return keptKeys.filter((key) => key !== "size") as readonly KeptByAnInput[] as readonly Extract<
    keyof Props,
    KeptByAnInput
  >[];
}

export type PickerInputRootSettings = Omit<
  SettingsOfAPicker,
  keyof PickerSettings<DatePickerType> | "controller" | "size"
> &
  PickerSettings<DatePickerType> &
  PickerInputSettings & {
    readonly type: DatePickerType;
    readonly attributes?: Readonly<Record<string, unknown>>;
    readonly closeOnChange: boolean;
    readonly valueFormat: string;
    readonly applyOnSubmit: boolean;
    readonly sortDates: boolean;
  };

type PickerInputRootProps = {
  root: Omit<
    PickerInputBaseProps,
    "children" | "dropdownOpened" | "onDropdownChange" | "type" | "value"
  >;
  settings: PickerInputRootSettings;
  picker: ValidComponent;
  firstLevel: CalendarLevel;
  period: PickedPeriod;
  formatter?: DateFormatter;
};

const firstOf = (value: DatePickerValue<DatePickerType> | undefined) =>
  toDateString(Array.isArray(value) ? value[0] : value);

function createOwnController(props: PickerInputRootProps): PickerInputController {
  const onDropdownOpenedChange = createMemo(() => props.settings.popoverProps?.onChange);
  return createPickerInput(
    {
      date: () => props.settings.date,
      get defaultDate() {
        const given =
          props.settings.value === undefined ? props.settings.defaultValue : props.settings.value;
        return firstOf(given) ?? props.settings.defaultDate;
      },
      get onDateChange() {
        return props.settings.onDateChange;
      },
      level: () => props.settings.level,
      get defaultLevel() {
        return clampLevel(
          props.settings.defaultLevel ?? props.firstLevel,
          props.settings.minLevel,
          props.settings.maxLevel,
        );
      },
      get onLevelChange() {
        return props.settings.onLevelChange;
      },
      dropdownOpened: () => props.settings.popoverProps?.opened,
      get defaultDropdownOpened() {
        return props.settings.popoverProps?.defaultOpened;
      },
      get onDropdownOpenedChange() {
        return onDropdownOpenedChange();
      },
    },
    props.firstLevel,
  );
}

export function PickerInputRoot(props: PickerInputRootProps): JSX.Element {
  const context = useDatesContext();
  let input: HTMLButtonElement | undefined;
  const own = untrack(() => createOwnController(props));
  const controller = createMemo(() => props.settings.controller ?? own);
  const held = createHeldDates(props.settings);
  const isOff = () => Boolean(props.settings.disabled || props.settings.readOnly);
  const value = createPickerInputValue({
    held,
    controller,
    isShown: () => controller().isDropdownOpened() && !isOff(),
    isDrafting: () => props.settings.dropdownType === "modal" && props.settings.applyOnSubmit,
    closeOnChange: () => props.settings.closeOnChange,
    sortDates: () => props.settings.sortDates,
  });
  const registered: RegisteredPickerInput = {
    get valueDate() {
      const fromTheInput = props.settings.controller ? null : props.settings.defaultDate;
      return firstOf(held.latest().value) ?? toDateString(fromTheInput) ?? null;
    },
    get fallbackDate() {
      return getDefaultClampedDate({
        minDate: props.settings.minDate,
        maxDate: props.settings.maxDate,
      });
    },
    get disabled() {
      return isOff();
    },
  };
  createRenderEffect(controller, (current) => current.registerPickerInput(registered));
  const tellAgent = agentOfDates("date-picker", {
    settings: props.settings,
    period: untrack(() => props.period),
    firstDayOfWeek: () => context.getFirstDayOfWeek(props.settings.firstDayOfWeek),
    held: held.selected,
    hasClearButton: () => Boolean(props.root.clearable),
    isOff: () =>
      isOff() ||
      Boolean(props.settings.dropdownType !== "modal" && props.settings.popoverProps?.disabled),
    isOffOnThePage: () => input?.matches(":disabled") === true,
    ask: value.ask,
  });
  const formattedValue = () =>
    getFormattedDate({
      type: props.settings.type,
      date: held.selected().value,
      locale: context.getLocale(props.settings.locale),
      format: props.settings.valueFormat,
      labelSeparator: context.getLabelSeparator(props.settings.labelSeparator),
      formatter: props.settings.valueFormatter ?? props.formatter,
    });
  const styling = merge(
    pickProps(props.root as Record<string, unknown>, [
      "classes",
      "styles",
      "wrappedTheme",
      "unstyled",
    ]),
    {
      get attributes() {
        return omit(props.settings.attributes ?? {}, "root");
      },
    },
  );
  const Picker = dynamic(() => props.picker);
  return (
    <PickerInputBase
      {...props.root}
      ref={[
        (element: HTMLButtonElement) => {
          input = element;
          tellAgent?.(element);
        },
        untrack(() => props.root.ref) ?? [],
      ]}
      disabled={props.settings.disabled}
      size={props.settings.size}
      variant={props.settings.variant}
      type={props.settings.type}
      value={held.selected().value}
      formattedValue={formattedValue()}
      dropdownOpened={controller().isDropdownOpened()}
      onDropdownChange={(opened) => inOnePress(() => controller().setDropdownOpened(opened))}
      onClear={value.clear}
      shouldClear={value.canClear()}
      onDropdownSubmit={value.isDrafting() ? value.submit : undefined}
      submitDisabled={!value.canSubmit()}
      withPresets={props.settings.presets !== undefined}
    >
      <ToldAsAWhole>
        <Picker
          {...pickProps(props.settings, pickerKeys)}
          {...styling}
          defaultValue={undefined}
          controller={controller()}
          value={value.shown().value}
          onChange={(next: DatePickerValue<DatePickerType>) =>
            value.choose(datesOf(props.settings.type, next))
          }
        />
      </ToldAsAWhole>
    </PickerInputBase>
  );
}

export function pickerInputClasses<Part extends string>(
  component: string,
  parts: Readonly<Record<Part, string>>,
): Record<Part, string> {
  return stableClassesLike(component, parts);
}
