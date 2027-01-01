import type { ComponentProps, JSX } from "@solidjs/web";
import { callHandler, isNamedSize, pickProps } from "@osechi/core/authoring";
import { merge, omit, Show, untrack } from "solid-js";
import { Calendar } from "#/src/Calendar.tsx";
import {
  calendarSettings,
  type CalendarSettings,
  createOwnCalendar,
} from "#/src/internal-calendar-settings.ts";
import { useDatesContext } from "#/src/dates-provider.tsx";
import { createWeeks } from "#/src/internal-picked-weeks.ts";
import { writeStart } from "#/src/internal-selected-dates.ts";
import { startOfWeek } from "#/src/internal-weeks.ts";
import type { StyledPart } from "#/src/internal-date-list.tsx";
import { DayPickerContext } from "#/src/internal-day-picker.tsx";
import type { QuartersListPart } from "#/src/internal-carrier-contexts.tsx";
import { getQuarterStart } from "#/src/get-quarter-start.ts";
import {
  ListOfAYearContext,
  type ListPartRole,
  type ShownList,
} from "#/src/internal-shown-list.tsx";
import { isSamePeriod } from "#/src/internal-periods.ts";
import { agentOfDates, type PickedPeriod } from "#/src/internal-picker-agent.ts";
import { PickerPresets } from "#/src/internal-picker-presets.tsx";
import { createPickerSelection } from "#/src/internal-picker-selection.ts";
import {
  type PickerPresetPart,
  pickerSettings,
  type PickerSettings,
  quarterSettings,
  type QuartersSettings,
  weekSettings,
  type WeeksSettings,
} from "#/src/internal-picker-settings.ts";
import type { CalendarLevel, DatePickerType, DateStringValue } from "#/src/types.ts";

export type SettingsOfAPicker = CalendarSettings &
  PickerSettings<DatePickerType> &
  Pick<QuartersSettings, (typeof quarterSettings)[number]> &
  Pick<WeeksSettings, (typeof weekSettings)[number]> & { readonly type: DatePickerType };

export type SettingsOfAQuarterPicker = SettingsOfAPicker &
  Required<Pick<QuartersSettings, "quartersListFormat">>;

type DrawnPicker<Period extends PickedPeriod, Part extends string = never> = {
  root: Omit<ComponentProps<"div">, "children">;
  settings: SettingsOfAPicker;
  period: Period;
  parts: (name: "root" | PickerPresetPart | Part) => StyledPart;
};

type PickerOfQuarters = DrawnPicker<"quarter", QuartersListPart> & {
  settings: SettingsOfAQuarterPicker;
};

type PickerRootProps = DrawnPicker<Exclude<PickedPeriod, "quarter">> | PickerOfQuarters;

const lowestLevels = {
  day: "month",
  week: "month",
  month: "year",
  quarter: "year",
  year: "decade",
} as const satisfies Record<PickedPeriod, CalendarLevel>;

const quarterListParts = {
  table: "quartersList",
  row: "quartersListRow",
  cell: "quartersListCell",
  control: "quartersListControl",
} as const satisfies Record<ListPartRole, QuartersListPart>;

const settingsAndChildren = [
  ...calendarSettings,
  ...pickerSettings,
  ...quarterSettings,
  ...weekSettings,
  "children",
] as const;

type KeptByAPicker = (typeof settingsAndChildren)[number];

export function keptOffThePicker<Props extends object>(): readonly Extract<
  keyof Props,
  KeptByAPicker
>[] {
  return settingsAndChildren as readonly KeptByAPicker[] as readonly Extract<
    keyof Props,
    KeptByAPicker
  >[];
}

export const wrappedByAPicker = Object.keys(Calendar.classes);

export const presetSizeOf = (props: {
  readonly presets?: object;
  readonly size?: CalendarSettings["size"];
}) => (props.presets && !isNamedSize(props.size) ? props.size : undefined);

function listOfQuarters(
  props: PickerOfQuarters,
  selection: ReturnType<typeof createPickerSelection>,
): ShownList {
  return {
    period: "quarter",
    get format() {
      return props.settings.quartersListFormat;
    },
    controlProps: (date) => ({
      ...selection.marksOf(date),
      ...props.settings.getQuarterControlProps?.(date),
    }),
    part: (role) => props.parts(quarterListParts[role]),
    pick: (date) => {
      selection.pick(date);
      props.settings.onQuarterSelect?.(date);
    },
    point: (event, date) => {
      selection.hover(date);
      props.settings.onQuarterMouseEnter?.(event, date);
    },
  };
}

export function PickerRoot(props: PickerRootProps): JSX.Element {
  const period = untrack(() => props.period);
  const own = createOwnCalendar(props.settings);
  const controller = () => props.settings.controller ?? own;
  const context = useDatesContext();
  const firstDayOfWeek = () => context.getFirstDayOfWeek(props.settings.firstDayOfWeek);
  const selection = createPickerSelection(props.settings, period === "week" ? "day" : period, {
    value:
      period === "week" ? writeStart((date) => startOfWeek(date, firstDayOfWeek())) : undefined,
    preset: period === "quarter" ? getQuarterStart : undefined,
  });
  const weeks =
    period === "week" ? createWeeks(props.settings, selection, firstDayOfWeek) : undefined;
  const lowestLevel = lowestLevels[period];
  const marksOf = (date: DateStringValue, listed: "day" | "month" | "year") => {
    if (period === listed) return selection.marksOf(date);
    if (weeks && listed === "day") return weeks.marksOfDay(date);
    const only = selection.single();
    return { selected: only !== null && isSamePeriod(date, only, listed) };
  };
  let rootElement: HTMLElement | undefined;
  const tellAgent = agentOfDates(
    "calendar",
    {
      settings: props.settings,
      period,
      firstDayOfWeek,
      held: selection.selected,
      canEmpty: () => Boolean(props.settings.allowDeselect) || props.settings.type === "multiple",
      ask: ({ value }) => {
        if ([value].flat().some((date) => date !== null)) {
          selection.choose(value, controller(), lowestLevel);
        } else selection.empty();
      },
    },
    () => Boolean(props.settings.static) || Boolean(rootElement?.closest("fieldset:disabled")),
  );
  const root = tellAgent
    ? merge(props.root, {
        ref: [
          (element: HTMLDivElement) => {
            rootElement = element;
            tellAgent(element);
          },
          untrack(() => props.root.ref) ?? [],
        ],
      })
    : props.root;
  const quarters = untrack(() =>
    props.period === "quarter" ? listOfQuarters(props, selection) : null,
  );
  const drawCalendar = (given: object) => (
    <Calendar
      {...given}
      {...pickProps(props.settings, calendarSettings)}
      controller={controller()}
      enableKeyboardNavigation={
        period === "quarter" ? false : props.settings.enableKeyboardNavigation
      }
      withWeekNumbers={weeks !== undefined || props.settings.withWeekNumbers}
      minLevel={lowestLevel === "month" ? props.settings.minLevel : lowestLevel}
      maxLevel={props.settings.maxLevel ?? (lowestLevel === "month" ? undefined : "decade")}
      hideOutsideDates={
        props.settings.hideOutsideDates ??
        (props.settings.numberOfColumns !== undefined && props.settings.numberOfColumns !== 1)
      }
      getDayProps={(date) => ({ ...marksOf(date, "day"), ...props.settings.getDayProps?.(date) })}
      getMonthControlProps={(date) => ({
        ...marksOf(date, "month"),
        ...props.settings.getMonthControlProps?.(date),
      })}
      getYearControlProps={(date) => ({
        ...marksOf(date, "year"),
        ...props.settings.getYearControlProps?.(date),
      })}
      onMonthMouseEnter={(event, date) => {
        if (period === "month") selection.hover(date);
        props.settings.onMonthMouseEnter?.(event, date);
      }}
      onYearMouseEnter={(event, date) => {
        if (period === "year") selection.hover(date);
        props.settings.onYearMouseEnter?.(event, date);
      }}
      onMonthSelect={(date) => {
        if (period === "month") selection.pick(date);
        props.settings.onMonthSelect?.(date);
      }}
      onYearSelect={(date) => {
        if (period === "year") selection.pick(date);
        props.settings.onYearSelect?.(date);
      }}
      onMouseLeave={(event) => {
        callHandler(props.root.onMouseLeave, event);
        selection.leave();
        weeks?.leave();
      }}
    />
  );

  return (
    <DayPickerContext value={weeks?.picker ?? (period === "day" ? selection : null)}>
      <ListOfAYearContext value={quarters}>
        <Show when={props.settings.presets} fallback={drawCalendar(root)}>
          {(presets) => (
            <div {...omit(root, "onMouseLeave")}>
              <PickerPresets
                presets={presets()}
                part={props.parts}
                onChoose={(value) => selection.choose(value, controller(), lowestLevel)}
              />
              {drawCalendar(props.parts("root"))}
            </div>
          )}
        </Show>
      </ListOfAYearContext>
    </DayPickerContext>
  );
}
