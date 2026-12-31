import type { JSX } from "@solidjs/web";
import { createUniqueId, onSettled, untrack } from "solid-js";
import type { createSegmentedControl } from "#/src/create-segmented-control.ts";

type SegmentPart = "control" | "input" | "label" | "innerLabel";

type SegmentedControlSegmentProps<Value> = {
  readonly item: { readonly value: Value; readonly label: JSX.Element };
  readonly control: Pick<
    ReturnType<typeof createSegmentedControl<Value>>,
    "isChosen" | "join" | "name" | "press"
  >;
  readonly part: (name: SegmentPart) => object;
  readonly disabled: boolean;
  readonly readOnly: boolean | undefined;
  readonly orientation: string;
  readonly separated: boolean;
};

const flag = (on: boolean | undefined) => (on ? "" : undefined);

export function SegmentedControlSegment<Value>(
  props: SegmentedControlSegmentProps<Value>,
): JSX.Element {
  let input: HTMLInputElement | undefined;
  let label: HTMLLabelElement | undefined;
  const id = createUniqueId();
  const inputPart = untrack(() => props.part("input"));
  const chosen = () => props.control.isChosen(props.item.value);
  onSettled(() => {
    if (input === undefined || label === undefined) return undefined;
    const parts = { input, label };
    return untrack(() => props.control.join(props.item.value, parts));
  });
  return (
    <div
      {...props.part("control")}
      data-active={flag(chosen())}
      data-orientation={props.orientation}
      data-separated={flag(props.separated)}
    >
      <input
        {...inputPart}
        ref={(element) => {
          input = element;
        }}
        type="radio"
        id={id}
        name={props.control.name()}
        value={String(props.item.value)}
        checked={chosen()}
        disabled={props.disabled}
        onChange={() => props.control.press(props.item.value)}
      />
      <label
        {...props.part("label")}
        ref={(element) => {
          label = element;
        }}
        for={id}
        data-active={flag(chosen() && !props.disabled)}
        data-disabled={flag(props.disabled)}
        data-read-only={flag(props.readOnly)}
      >
        <span {...props.part("innerLabel")}>{props.item.label}</span>
      </label>
    </div>
  );
}
