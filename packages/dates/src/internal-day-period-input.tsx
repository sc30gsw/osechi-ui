import type { ComponentProps, JSX } from "@solidjs/web";
import { callHandler } from "@osechi/core/authoring";
import { createEffect, createSignal, flush, Show } from "solid-js";
import {
  type DayPeriod,
  dayPeriodKeyStep,
  dayPeriodNamed,
  type DayPeriodStep,
  dayPeriodTextStep,
} from "#/src/internal-day-period.ts";
import type { FieldPart } from "#/src/internal-spin-input.tsx";
import type { TimePickerAmPmLabels } from "#/src/types.ts";

type SelectEvents = Pick<
  ComponentProps<"select">,
  "onBlur" | "onChange" | "onClick" | "onFocus" | "onKeyDown" | "onMouseDown" | "onPaste"
>;

type DayPeriodRef = ((element: HTMLElement) => void) | undefined | DayPeriodRef[];

type DayPeriodInputProps = {
  readonly value: DayPeriod | null;
  readonly labels: TimePickerAmPmLabels;
  readonly isTyped: boolean;
  readonly label: string | undefined;
  readonly readOnly: boolean | undefined;
  readonly disabled: boolean | undefined;
  readonly part: FieldPart;
  readonly given:
    | (SelectEvents & Pick<ComponentProps<"select">, "aria-label" | "class" | "style">)
    | undefined;
  readonly ref: DayPeriodRef;
  readonly onValue: (value: DayPeriod | null) => void;
  readonly onPrevious: () => void;
  readonly onPasted: (text: string) => void;
};

const emptyLabel = "--";

export function DayPeriodInput(props: DayPeriodInputProps): JSX.Element {
  let select: HTMLSelectElement | undefined;
  const [typed, setTyped] = createSignal("");
  const label = () => (props.value === null ? "" : props.labels[props.value]);
  const take = (step: DayPeriodStep) => {
    setTyped(step.typed);
    if (step.value !== undefined) props.onValue(step.value);
    if (step.moves === "previous") props.onPrevious();
    flush();
  };
  const hear = (name: keyof SelectEvents, event: Event): boolean => {
    callHandler(props.given?.[name], event);
    return !event.defaultPrevented;
  };
  const events = {
    onKeyDown: (event: KeyboardEvent) => {
      if (!hear("onKeyDown", event) || props.readOnly) return;
      const step = dayPeriodKeyStep(event, { value: props.value, typed: typed() }, props.labels);
      if (step === undefined) return;
      event.preventDefault();
      take(step);
    },
    onClick: (event: MouseEvent) => {
      if (hear("onClick", event)) event.stopPropagation();
    },
    onMouseDown: (event: MouseEvent) => {
      if (hear("onMouseDown", event)) event.stopPropagation();
    },
    onPaste: (event: ClipboardEvent) => {
      if (!hear("onPaste", event)) return;
      event.preventDefault();
      if (!props.readOnly) props.onPasted(event.clipboardData?.getData("text") ?? "");
    },
    onFocus: (event: FocusEvent) => void hear("onFocus", event),
    onBlur: (event: FocusEvent) => {
      setTyped("");
      hear("onBlur", event);
    },
  };
  const own = {
    "data-am-pm": "",
    tabindex: -1,
    get "aria-label"() {
      return props.label ?? props.given?.["aria-label"];
    },
    get disabled() {
      return props.disabled;
    },
  };
  const field = props.part("field", () => props.given);
  const shown = () => typed() || label() || emptyLabel;
  const takeText = (input: HTMLInputElement, isErasing = false) => {
    if (!props.readOnly && input.value !== shown() && !(isErasing && input.value !== "")) {
      take(dayPeriodTextStep(input.value.replace(shown(), ""), typed(), props.labels));
    }
    input.value = shown();
  };
  createEffect(
    () => ({ value: label(), am: props.labels.am, pm: props.labels.pm }),
    ({ value }) => {
      if (select) select.value = value;
    },
  );
  return (
    <Show
      when={props.isTyped}
      fallback={
        <select
          {...field}
          {...events}
          {...own}
          value={label()}
          ref={[
            (element: HTMLSelectElement) => {
              select = element;
            },
            props.ref,
          ]}
          onChange={(event) => {
            if (hear("onChange", event) && !props.readOnly) {
              props.onValue(dayPeriodNamed(event.currentTarget.value, props.labels));
            }
            event.currentTarget.value = label();
          }}
        >
          <option value="">{emptyLabel}</option>
          <option value={props.labels.am}>{props.labels.am}</option>
          <option value={props.labels.pm}>{props.labels.pm}</option>
        </select>
      }
    >
      <input
        type="text"
        {...field}
        {...events}
        {...own}
        ref={props.ref}
        autocomplete="off"
        readonly={props.readOnly}
        size={shown().length + 1}
        value={shown()}
        onInput={(event) => {
          if (event.isComposing) return;
          takeText(event.currentTarget, event.inputType.startsWith("delete"));
        }}
        onCompositionEnd={(event) => takeText(event.currentTarget)}
      />
    </Show>
  );
}
