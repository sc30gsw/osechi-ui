import type { JSX } from "@solidjs/web";
import { ScrollArea, type ScrollAreaProps, SimpleGrid } from "@osechi/core";
import { createEffect, For, Show } from "solid-js";
import { type SpinRange, spinValues } from "#/src/internal-spin-value.ts";
import { type DayPeriod, dayPeriods, hourOfTheDay } from "#/src/internal-day-period.ts";
import { clockText, isSameTime } from "#/src/internal-time.ts";
import type { TimeFields, TimeSettings } from "#/src/internal-time-fields.ts";
import { isPresetOutside, isTimeOutside } from "#/src/internal-time-limits.ts";
import { TimeValue } from "#/src/time-value.tsx";
import type { TimePickerField } from "#/src/types.ts";
import type { TimePickerPresetGroup, TimePickerPresets } from "#/src/time-value.tsx";

type DropdownPart =
  | "control"
  | "controlsList"
  | "controlsListGroup"
  | "presetControl"
  | "presetsGroup"
  | "presetsGroupLabel"
  | "presetsRoot"
  | "scrollarea";

type Shared = {
  readonly part: (name: DropdownPart) => object;
  readonly unstyled: boolean | undefined;
  readonly maxHeight: number;
  readonly scrollAreaProps: Omit<ScrollAreaProps, "children"> | undefined;
};

type TimeControlProps = {
  readonly shared: Shared;
  readonly value: number | string;
  readonly isChosen: boolean;
  readonly isOutside: boolean;
  readonly onChoose: () => void;
};

function TimeControl(props: TimeControlProps): JSX.Element {
  return (
    <button
      type="button"
      tabindex={-1}
      data-value={props.value}
      data-active={props.isChosen ? "" : undefined}
      data-disabled={props.isOutside ? "" : undefined}
      aria-disabled={props.isOutside ? "true" : undefined}
      aria-pressed={props.isChosen ? "true" : "false"}
      onClick={() => {
        if (!props.isOutside) props.onChoose();
      }}
      {...props.shared.part("control")}
    >
      {typeof props.value === "number" ? clockText([props.value]) : props.value}
    </button>
  );
}

function isWithin(element: Element, frame: Element): boolean {
  const inner = element.getBoundingClientRect();
  const outer = frame.getBoundingClientRect();
  return inner.top >= outer.top && inner.bottom <= outer.bottom;
}

function NumbersList(props: {
  readonly shared: Shared;
  readonly label: string | undefined;
  readonly range: SpinRange & { step: number };
  readonly isReversed: boolean | undefined;
  readonly value: number | null;
  readonly isOutside: (value: number) => boolean;
  readonly onChoose: (value: number) => void;
}): JSX.Element {
  let viewport: HTMLElement | undefined;
  const values = () =>
    props.isReversed ? spinValues(props.range).reverse() : spinValues(props.range);
  createEffect(
    () => props.value,
    (value) => {
      if (value === null) return;
      const frame = requestAnimationFrame(() => {
        const chosen = viewport?.querySelector(`[data-value="${value}"]`);
        if (viewport && chosen && !isWithin(chosen, viewport)) {
          chosen.scrollIntoView({ block: "nearest" });
        }
      });
      return () => cancelAnimationFrame(frame);
    },
  );
  return (
    <ScrollArea
      h={props.shared.maxHeight}
      type="never"
      unstyled={props.shared.unstyled}
      {...props.shared.part("scrollarea")}
      {...props.shared.scrollAreaProps}
      viewportProps={{ tabindex: -1, ...props.shared.scrollAreaProps?.viewportProps }}
      viewportRef={(element) => {
        viewport = element;
        props.shared.scrollAreaProps?.viewportRef?.(element);
      }}
    >
      <div role="group" aria-label={props.label} {...props.shared.part("controlsList")}>
        <For each={values()}>
          {(value) => (
            <TimeControl
              shared={props.shared}
              value={value}
              isChosen={props.value === value}
              isOutside={props.isOutside(value)}
              onChoose={() => props.onChoose(value)}
            />
          )}
        </For>
      </div>
    </ScrollArea>
  );
}

export type TimeRanges = Readonly<
  Record<"hours" | "minutes" | "seconds", SpinRange & { step: number }>
>;

export type TimeChoice =
  | { readonly field: "hours" | "minutes" | "seconds"; readonly value: number }
  | { readonly field: "amPm"; readonly value: DayPeriod };

export function TimeLists(props: {
  readonly shared: Shared;
  readonly fields: TimeFields;
  readonly ranges: TimeRanges;
  readonly labels: Readonly<Partial<Record<TimePickerField, string>>>;
  readonly settings: TimeSettings;
  readonly isReversed: boolean | undefined;
  readonly onChoose: (choice: TimeChoice) => void;
}): JSX.Element {
  const numbers = () =>
    props.settings.withSeconds
      ? (["hours", "minutes", "seconds"] as const)
      : (["hours", "minutes"] as const);
  const hoursOfTheDay = (hours: number, amPm: DayPeriod | null) => {
    if (props.settings.format === "24h") return [hours];
    const periods = amPm === null ? dayPeriods : [amPm];
    return periods.map((period) => hourOfTheDay(hours, period));
  };
  const isOutside = ({ field, value }: TimeChoice) => {
    const fields = props.fields;
    const areOutside = (from: readonly number[], ...after: readonly number[]) =>
      from.every((hour) => isTimeOutside([hour, ...after], props.settings));
    if (field === "hours") return areOutside(hoursOfTheDay(value, fields.amPm));
    if (field === "amPm") {
      return areOutside(Array.from({ length: 12 }, (_, hour) => hourOfTheDay(hour, value)));
    }
    if (fields.hours === null) return false;
    const hours = hoursOfTheDay(fields.hours, fields.amPm);
    if (field === "minutes") return areOutside(hours, value);
    return fields.minutes !== null && areOutside(hours, fields.minutes, value);
  };
  return (
    <div {...props.shared.part("controlsListGroup")}>
      <For each={numbers()}>
        {(field) => (
          <NumbersList
            shared={props.shared}
            label={props.labels[field]}
            range={props.ranges[field]}
            isReversed={props.isReversed}
            value={props.fields[field]}
            isOutside={(value) => isOutside({ field, value })}
            onChoose={(value) => props.onChoose({ field, value })}
          />
        )}
      </For>
      <Show when={props.settings.format === "12h"}>
        <div role="group" aria-label={props.labels.amPm} {...props.shared.part("controlsList")}>
          <For each={dayPeriods}>
            {(period) => (
              <TimeControl
                shared={props.shared}
                value={props.settings.amPmLabels[period]}
                isChosen={props.fields.amPm === period}
                isOutside={isOutside({ field: "amPm", value: period })}
                onChoose={() => props.onChoose({ field: "amPm", value: period })}
              />
            )}
          </For>
        </div>
      </Show>
    </div>
  );
}

type PresetsProps = {
  readonly shared: Shared;
  readonly value: string;
  readonly settings: TimeSettings;
  readonly onChoose: (time: string) => void;
};

function PresetsGrid(props: PresetsProps & { readonly times: readonly string[] }): JSX.Element {
  return (
    <SimpleGrid cols={props.settings.withSeconds ? 2 : 3} spacing={4}>
      <For each={props.times}>
        {(time) => {
          const isChosen = () => isSameTime(time, props.value, props.settings.withSeconds);
          const isOutside = () => isPresetOutside(time, props.settings);
          return (
            <button
              type="button"
              tabindex={-1}
              data-disabled={isOutside() ? "" : undefined}
              aria-disabled={isOutside() ? "true" : undefined}
              data-active={isChosen() ? "" : undefined}
              aria-pressed={isChosen() ? "true" : "false"}
              onClick={() => {
                if (!isOutside()) props.onChoose(time);
              }}
              {...props.shared.part("presetControl")}
            >
              <TimeValue
                value={time}
                format={props.settings.format}
                amPmLabels={props.settings.amPmLabels}
                withSeconds={props.settings.withSeconds}
              />
            </button>
          );
        }}
      </For>
    </SimpleGrid>
  );
}

function isGrouped(presets: TimePickerPresets): presets is readonly TimePickerPresetGroup[] {
  return typeof presets[0] === "object";
}

export function TimePresets(
  props: PresetsProps & { readonly presets: TimePickerPresets },
): JSX.Element {
  const groups = () => (isGrouped(props.presets) ? props.presets : []);
  const times = () => (isGrouped(props.presets) ? [] : props.presets);
  return (
    <Show when={props.presets.length > 0}>
      <ScrollArea.Autosize
        mah={props.shared.maxHeight}
        type="never"
        unstyled={props.shared.unstyled}
        {...props.shared.part("scrollarea")}
        {...props.shared.scrollAreaProps}
        viewportProps={{ tabindex: -1, ...props.shared.scrollAreaProps?.viewportProps }}
      >
        <div {...props.shared.part("presetsRoot")}>
          <For each={groups()} fallback={<PresetsGrid {...props} times={times()} />}>
            {(group) => (
              <div {...props.shared.part("presetsGroup")}>
                <div {...props.shared.part("presetsGroupLabel")}>{group.label}</div>
                <PresetsGrid {...props} times={group.values} />
              </div>
            )}
          </For>
        </div>
      </ScrollArea.Autosize>
    </Show>
  );
}
