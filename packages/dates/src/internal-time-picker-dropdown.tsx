import type { JSX } from "@solidjs/web";
import { ScrollArea, type ScrollAreaProps, SimpleGrid } from "@osechi/core";
import { createEffect, For, Show } from "solid-js";
import { type SpinRange, spinValues } from "#/src/internal-spin-value.ts";
import { clockText, isSameTime, type TimeFields } from "#/src/internal-time.ts";
import type { TimeField } from "#/src/internal-time-picker.ts";
import { TimeValue } from "#/src/time-value.tsx";
import type { TimePickerAmPmLabels, TimePickerFormat } from "#/src/types.ts";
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

type ControlProps<Value> = {
  readonly shared: Shared;
  readonly value: Value;
  readonly isChosen: boolean;
  readonly onChoose: (value: Value) => void;
};

function TimeControl<Value extends number | string>(props: ControlProps<Value>): JSX.Element {
  return (
    <button
      type="button"
      tabindex={-1}
      data-value={props.value}
      data-active={props.isChosen ? "" : undefined}
      aria-pressed={props.isChosen ? "true" : "false"}
      onClick={() => props.onChoose(props.value)}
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
              onChoose={props.onChoose}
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

export function TimeLists(props: {
  readonly shared: Shared;
  readonly fields: Readonly<TimeFields>;
  readonly ranges: TimeRanges;
  readonly labels: Readonly<Partial<Record<TimeField, string>>>;
  readonly amPmLabels: TimePickerAmPmLabels | undefined;
  readonly withSeconds: boolean;
  readonly isReversed: boolean | undefined;
  readonly onChoose: <Field extends TimeField>(field: Field, value: TimeFields[Field]) => void;
}): JSX.Element {
  const numbers = () =>
    props.withSeconds
      ? (["hours", "minutes", "seconds"] as const)
      : (["hours", "minutes"] as const);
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
            onChoose={(value) => props.onChoose(field, value)}
          />
        )}
      </For>
      <Show when={props.amPmLabels}>
        {(labels) => (
          <div role="group" aria-label={props.labels.amPm} {...props.shared.part("controlsList")}>
            <For each={[labels().am, labels().pm]}>
              {(label) => (
                <TimeControl
                  shared={props.shared}
                  value={label}
                  isChosen={props.fields.amPm === label}
                  onChoose={(value) => props.onChoose("amPm", value)}
                />
              )}
            </For>
          </div>
        )}
      </Show>
    </div>
  );
}

type PresetsProps = {
  readonly shared: Shared;
  readonly value: string;
  readonly format: TimePickerFormat;
  readonly amPmLabels: TimePickerAmPmLabels;
  readonly withSeconds: boolean;
  readonly onChoose: (time: string) => void;
};

function PresetsGrid(props: PresetsProps & { readonly times: readonly string[] }): JSX.Element {
  return (
    <SimpleGrid cols={props.withSeconds ? 2 : 3} spacing={4}>
      <For each={props.times}>
        {(time) => {
          const isChosen = () => isSameTime(time, props.value, props.withSeconds);
          return (
            <button
              type="button"
              data-active={isChosen() ? "" : undefined}
              aria-pressed={isChosen() ? "true" : "false"}
              onClick={() => props.onChoose(time)}
              {...props.shared.part("presetControl")}
            >
              <TimeValue
                value={time}
                format={props.format}
                amPmLabels={props.amPmLabels}
                withSeconds={props.withSeconds}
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
