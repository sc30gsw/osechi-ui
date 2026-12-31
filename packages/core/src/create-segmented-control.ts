import { createSignal, createUniqueId, latest, onSettled, untrack } from "solid-js";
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
  const first = untrack(() => props.defaultValue ?? firstSegment(segments()));
  const [value, setValue, controlled] = createShownValue<Value | null>({
    value: () => props.value,
    finalValue: () => first,
  });
  const [track, setTrack] = createSignal<HTMLDivElement>();
  const [joined, setJoined] = createSignal<ReadonlyMap<Value, Parts>>(new Map());
  const indicator = createFloatingIndicator({
    target: () => {
      const chosen = value();
      return chosen === null ? undefined : joined().get(chosen)?.label;
    },
    parent: track,
    waitsForParent: () => false,
    onCall: () => undefined,
  });

  const showTheValueAgain = () => {
    const chosen = untrack(() => latest(value));
    for (const [each, { input }] of untrack(joined)) input.checked = each === chosen;
  };
  const take = (signal: SegmentSignal<Value>) => {
    const { held, asked } = afterSegmentSignal(signal);
    if (held !== undefined) setValue(held);
    if (asked !== undefined) {
      const label = untrack(joined).get(asked)?.label;
      label?.scrollIntoView({ block: "nearest", inline: "nearest" });
      props.onChange?.(asked);
    }
    setTimeout(showTheValueAgain);
  };

  afterFormReset(
    () => root,
    () => root?.closest("form"),
    () => take({ name: "reset", first, controlled: untrack(controlled) }),
  );
  onSettled(() => {
    setTrack(root);
  });
  return {
    adopt: (element: HTMLDivElement) => {
      root = element;
    },
    indicator,
    name: () => props.name ?? generatedName,
    isChosen: (segment: Value) => value() === segment,
    press: (to: Value) => take({ name: "press", to, readOnly: props.readOnly === true }),
    join: (segment: Value, parts: Parts) => {
      setJoined((before) => new Map(before).set(segment, parts));
      if (parts.input.checked && untrack(value) !== segment) {
        if (untrack(controlled) || props.readOnly) showTheValueAgain();
        else setValue(segment);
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
