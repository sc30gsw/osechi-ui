import { type Accessor, createEffect, createSignal, latest, untrack } from "solid-js";
import type { DayPeriod } from "#/src/internal-day-period.ts";
import {
  clampStep,
  clearStep,
  fieldsStep,
  hoursLeftStep,
  hoursStep,
  isHoldingAny,
  numberInTheField,
  pasteStep,
  type TimeStep,
  timeStep,
} from "#/src/internal-time-picker.ts";
import {
  defaultAmPmLabels,
  inFormat,
  readTimeFields,
  type TimeFields,
  type TimeSettings,
  writeTimeFields,
} from "#/src/internal-time-fields.ts";
import type {
  TimePickerAmPmLabels,
  TimePickerField,
  TimePickerFormat,
  TimePickerPasteSplit,
  TimePickerType,
} from "#/src/types.ts";

type ReadOnce<Value> = Value;

export type CreateTimePickerOptions = {
  /** While it reads anything but `undefined`, the app holds the time, written `HH:mm`, or `HH:mm:ss` with `withSeconds`, and `""` for none. */
  value?: Accessor<string | undefined>;
  /** The time at first while `value` is not given or is `""`. */
  defaultValue?: ReadOnce<string>;
  /** Called with the time once every field has a value, and with `""` when a whole time loses one, on `clear`, and when `setValue` is given no time. */
  onChange?: (value: string) => void;
  /** `duration` holds a length of time: the hours pass 24 and `format` is not read. */
  type?: Accessor<TimePickerType | undefined>;
  /** The 24-hour clock, or the 12-hour one with a field for the day period. */
  format?: Accessor<TimePickerFormat | undefined>;
  /** What stands for the two halves of the day, `AM` and `PM` unless given. */
  amPmLabels?: Accessor<TimePickerAmPmLabels | undefined>;
  /** Makes the seconds a part of the time. */
  withSeconds?: Accessor<boolean | undefined>;
  /** The earliest time, for the dropdown, `clamp` and a pasted time. */
  min?: Accessor<string | undefined>;
  /** The latest time, for the dropdown, `clamp` and a pasted time. */
  max?: Accessor<string | undefined>;
  /** Reads a pasted text as a time, in place of the reading of `HH:mm` and `HH:mm:ss`. */
  pasteSplit?: TimePickerPasteSplit;
};

type FocusField = (field: TimePickerField) => void;

export type TimePickerController = {
  /** The time on the 24-hour clock, or `""` while a field is empty. */
  readonly getValue: Accessor<string>;
  /** The hours as the field shows them, or `null` while it is empty. */
  readonly getHours: Accessor<number | null>;
  /** The minutes, or `null` while their field is empty. */
  readonly getMinutes: Accessor<number | null>;
  /** The seconds, or `null` while their field is empty. */
  readonly getSeconds: Accessor<number | null>;
  /** The day period, or `null` while its field is empty and on the 24-hour clock. */
  readonly getAmPm: Accessor<DayPeriod | null>;
  /** Whether any field holds something. */
  readonly hasValue: Accessor<boolean>;
  /** Fills the fields with a time, and empties them with a text that is none. */
  readonly setValue: (value: string) => void;
  /** Fills or empties the hours, from 0 to 23. On the 12-hour clock, 14 turns into 2. A `duration` takes more hours. */
  readonly setHours: (hours: number | null) => void;
  /** Fills or empties the minutes, from 0 to 59. */
  readonly setMinutes: (minutes: number | null) => void;
  /** Fills or empties the seconds, from 0 to 59. */
  readonly setSeconds: (seconds: number | null) => void;
  /** Fills or empties the day period. It does nothing on the 24-hour clock. */
  readonly setAmPm: (amPm: DayPeriod | null) => void;
  /** Empties every field and moves the focus to the hours. */
  readonly clear: () => void;
  /** Turns a time outside `min` and `max` into the nearest of them. */
  readonly clamp: () => void;
  /** Moves the focus to a field. It does nothing while no picker is on the page. */
  readonly focus: FocusField;
  /** What the picker shows, from the options. */
  readonly settings: TimeSettings;
  /** The picker calls it once it is there, and what it returns when it leaves. An app does not. */
  readonly registerPicker: (focus: FocusField) => () => void;
  /** The picker calls it with a pasted text. An app does not. */
  readonly paste: (text: string) => void;
  /** The picker calls it as the focus leaves the hours, where `00` turns into `12` on the 12-hour clock. An app does not. */
  readonly leaveTheHours: () => void;
};

type Held = {
  readonly fields: TimeFields;
  readonly format: TimePickerFormat;
  readonly given: string | undefined;
  readonly told: string | undefined;
};

/** Holds the fields of a `TimePicker`, so that an app can read and change them from outside, a time that is not whole yet included. Give what it returns to the `controller` prop. */
export function createTimePicker(options: CreateTimePickerOptions = {}): TimePickerController {
  const settings = {
    get type() {
      return options.type?.() ?? "time";
    },
    get format() {
      return this.type === "duration" ? "24h" : (options.format?.() ?? "24h");
    },
    get amPmLabels() {
      return options.amPmLabels?.() ?? defaultAmPmLabels;
    },
    get withSeconds() {
      return Boolean(options.withSeconds?.());
    },
    get min() {
      return options.min?.();
    },
    get max() {
      return options.max?.();
    },
  } satisfies TimeSettings;
  const textOf = (held: Held) => writeTimeFields(shownFields(held), settings);
  const shownFields = (held: Held) => inFormat(held.fields, held.format, settings.format);
  const isEcho = (given: string | undefined, held: Held) =>
    given === undefined || given === held.given || (given === held.told && given === textOf(held));
  const [held, setHeld] = createSignal<Held>((before) => {
    const given = options.value?.();
    if (before !== undefined && isEcho(given, before)) return { ...before, given };
    const text = given || (before === undefined && untrack(() => options.defaultValue)) || "";
    return {
      fields: readTimeFields(text, settings),
      format: settings.format,
      given,
      told: given,
    };
  });
  let staged: { readonly over: Held; readonly held: Held } | undefined;
  const now = () => {
    const shown = latest(held);
    return staged?.over === shown ? staged.held : shown;
  };
  const fields = () => shownFields(now());
  const take = (stepFrom: (before: TimeFields) => TimeStep | undefined) =>
    untrack(() => {
      const step = stepFrom(fields());
      if (step === undefined) return;
      const { given, told } = now();
      const next = {
        fields: step.fields,
        format: settings.format,
        given,
        told: step.tells ?? told,
      };
      staged = { over: latest(held), held: next };
      setHeld(next);
      if (step.tells !== undefined) options.onChange?.(step.tells);
    });
  const change = (part: Partial<TimeFields>) =>
    take((before) => fieldsStep(before, part, settings));
  createEffect(
    () => settings.format,
    (format, before) => {
      if (before === undefined) return;
      untrack(() => {
        const shown = now();
        const { withSeconds } = settings;
        const turned = (as: TimePickerFormat) => inFormat(shown.fields, shown.format, as);
        const text = writeTimeFields(turned(format), { format, withSeconds });
        const wasText = writeTimeFields(turned(before), { format: before, withSeconds });
        setHeld({ ...shown, fields: turned(format), format });
        if (text !== wasText) options.onChange?.(text);
      });
    },
  );
  const pickers = new Set<FocusField>();
  const focus: FocusField = (field) => [...pickers].at(-1)?.(field);
  return {
    settings,
    focus,
    getValue: () => textOf(now()),
    getHours: () => fields().hours,
    getMinutes: () => fields().minutes,
    getSeconds: () => fields().seconds,
    getAmPm: () => fields().amPm,
    hasValue: () => isHoldingAny(fields()),
    setValue: (value) => take(() => timeStep(value, settings)),
    setHours: (hours) => take((before) => hoursStep(before, hours, settings)),
    setMinutes: (minutes) => change({ minutes: numberInTheField(minutes, 59) }),
    setSeconds: (seconds) => change({ seconds: numberInTheField(seconds, 59) }),
    setAmPm: (amPm) =>
      take((before) =>
        settings.format === "12h" ? fieldsStep(before, { amPm }, settings) : undefined,
      ),
    clear: () => {
      take(clearStep);
      focus("hours");
    },
    clamp: () => take((before) => clampStep(before, settings)),
    paste: (text) => take(() => pasteStep(text, settings, options.pasteSplit)),
    leaveTheHours: () => take((before) => hoursLeftStep(before, settings)),
    registerPicker: (focusField) => {
      pickers.add(focusField);
      return () => {
        pickers.delete(focusField);
      };
    },
  };
}
