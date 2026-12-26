import { createUncontrolled } from "@osechi/primitives";
import { createMemo, createSignal, createUniqueId, onSettled } from "solid-js";
import type { JoiningCard } from "#/src/radio-context.ts";
import { tabStopOf, valueAsked } from "#/src/radio-group-states.ts";
import type { RadioSize, RadioValue } from "#/src/radio-types.ts";

type RadioGroupState = {
  readonly value?: RadioValue | null;
  readonly defaultValue?: RadioValue | null;
  readonly onChange?: (value: RadioValue) => void;
  readonly disabled?: boolean;
  readonly readOnly?: boolean;
  readonly name?: string;
  readonly size?: RadioSize;
};

type PlacedCard = JoiningCard & { readonly element: HTMLButtonElement };

const inPageOrder = (one: PlacedCard, other: PlacedCard) =>
  one.element.compareDocumentPosition(other.element) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;

export function createRadioGroup(props: RadioGroupState) {
  const generatedName = createUniqueId();
  const [value, setValue] = createUncontrolled<RadioValue | null>({
    value: () => props.value,
    finalValue: () => (props.defaultValue === undefined ? "" : props.defaultValue),
  });
  const [cards, setCards] = createSignal<readonly PlacedCard[]>([]);
  const tabStop = createMemo(() =>
    tabStopOf(
      cards().map(({ element, checked, disabled }) => ({
        element,
        checked: checked(),
        disabled: disabled(),
      })),
    ),
  );
  return {
    has: (item: unknown) => value() === item,
    disabled: () => props.disabled === true,
    name: () => props.name ?? generatedName,
    size: () => props.size,
    press: (item: RadioValue) => {
      const asked = valueAsked(item, { readOnly: props.readOnly === true });
      if (asked === undefined) return;
      setValue(asked);
      props.onChange?.(asked);
    },
    join: (card: JoiningCard) => {
      let element: HTMLButtonElement | undefined;
      onSettled(() => {
        if (element === undefined) return undefined;
        const placed = { ...card, element };
        setCards((before) => [...before, placed].toSorted(inPageOrder));
        return () => setCards((before) => before.filter((each) => each !== placed));
      });
      return {
        ref: (given: HTMLButtonElement) => {
          element = given;
        },
        tabindex: () => {
          const stop = tabStop();
          return stop === undefined || stop.element === element ? 0 : -1;
        },
      };
    },
  };
}
