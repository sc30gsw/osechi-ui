import { createMemo, createSignal, createUniqueId, latest, untrack } from "solid-js";
import { afterFormReset } from "#/src/after-form-reset.ts";
import { createFloatingIndicator } from "#/src/create-floating-indicator.ts";
import {
  afterSegmentSignal,
  firstSegment,
  type Segment,
  type SegmentSignal,
} from "#/src/segmented-control-states.ts";
import { createShownValue } from "#/src/shown-value.ts";

type SegmentedControlState<Value> = {
  readonly value?: Value;
  readonly defaultValue?: Value;
  readonly onChange?: (value: Value) => void;
  readonly readOnly?: boolean;
  readonly name?: string;
};

type Parts = { readonly input: HTMLInputElement; readonly label: HTMLLabelElement };

export function createSegmentedControl<Value>(
  props: SegmentedControlState<Value>,
  segments: () => readonly Segment<Value>[],
) {
  let root: HTMLDivElement | undefined;
  const generatedName = createUniqueId();
  const first = createMemo<Value | null>(
    (before) => before ?? props.defaultValue ?? firstSegment(segments()),
  );
  const [chosen, setChosen, controlled] = createShownValue<Value | null>({
    value: () => props.value,
    finalValue: null,
  });
  const value = () => chosen() ?? first();
  const [joined, setJoined] = createSignal<ReadonlyMap<Value, Parts>>(new Map());
  const indicator = createFloatingIndicator({
    target: () => {
      const segment = value();
      return segment === null ? undefined : joined().get(segment)?.label;
    },
    parent: () => (joined().size > 0 ? root : undefined),
    waitsForParent: () => false,
    onCall: () => undefined,
  });

  const showTheValueAgain = () => {
    const shown = String(untrack(() => latest(value)));
    for (const radio of root?.querySelectorAll<HTMLInputElement>('input[type="radio"]') ?? []) {
      radio.checked = radio.value === shown;
    }
  };
  const take = (signal: SegmentSignal<Value>) => {
    const { held, asked } = afterSegmentSignal(signal);
    if (held !== undefined) setChosen(held);
    if (asked !== undefined) {
      const label = untrack(joined).get(asked)?.label;
      label?.scrollIntoView({ block: "nearest", inline: "nearest" });
      props.onChange?.(asked);
    }
    setTimeout(showTheValueAgain);
  };

  return {
    adopt: (element: HTMLDivElement) => {
      root = element;
    },
    followTheForm: () =>
      afterFormReset(
        () => root,
        () => root?.closest("form"),
        () => take({ name: "reset", first: untrack(first), controlled: untrack(controlled) }),
      ),
    indicator,
    name: () => props.name ?? generatedName,
    isChosen: (segment: Value) => value() === segment,
    press: (to: Value) => take({ name: "press", to, readOnly: props.readOnly === true }),
    join: (segment: Value, parts: Parts) => {
      setJoined((before) => new Map(before).set(segment, parts));
      if (parts.input.checked && untrack(value) !== segment) {
        if (untrack(controlled) || props.readOnly) showTheValueAgain();
        else setChosen(segment);
      }
      return () =>
        setJoined((before) => {
          if (before.get(segment) !== parts) return before;
          const left = new Map(before);
          left.delete(segment);
          return left;
        });
    },
  };
}
