import { createMutationObserver, createResizeObserver } from "@osechi/primitives";
import { createMemo, createSignal, createUniqueId, flush, onSettled, untrack } from "solid-js";
import { takesFocus } from "#/src/radio-arrows.ts";
import { tabStopOf, valueAsked } from "#/src/radio-group-states.ts";
import type { RadioSize, RadioValue } from "#/src/radio-types.ts";
import { createShownValue } from "#/src/shown-value.ts";

type RadioGroupState = {
  readonly value?: RadioValue | null;
  readonly defaultValue?: RadioValue | null;
  readonly onChange?: (value: RadioValue) => void;
  readonly disabled?: boolean;
  readonly readOnly?: boolean;
  readonly name?: string;
  readonly size?: RadioSize;
};

const whatMovesTheTabStop = ["aria-checked", "class", "disabled", "hidden", "inert", "style"];

type PlacedCard = {
  readonly element: HTMLButtonElement;
  readonly size: () => unknown;
  readonly value: () => RadioValue | undefined;
};

const inPageOrder = ({ element: one }: PlacedCard, { element: other }: PlacedCard) =>
  one.compareDocumentPosition(other) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;

export function createRadioGroup(props: RadioGroupState) {
  const generatedName = createUniqueId();
  let isUsersKey = false;
  const [value, setValue, controlled] = createShownValue<RadioValue | null>({
    value: () => props.value,
    finalValue: () => (props.defaultValue === undefined ? "" : props.defaultValue),
  });
  const [cards, setCards] = createSignal<readonly PlacedCard[]>([]);
  const lookAgain = () => setCards((before) => [...before]);
  const itemsRef: (element: HTMLDivElement) => void = createMutationObserver(lookAgain, {
    attributeFilter: whatMovesTheTabStop,
    childList: true,
    subtree: true,
  });
  const tabStop = createMemo(() => {
    const placed = cards().toSorted(inPageOrder);
    for (const { size } of placed) size();
    const stopAmong = (takes: (card: HTMLButtonElement) => boolean) =>
      tabStopOf(
        placed.map(({ element }) => ({
          element,
          checked: element.getAttribute("aria-checked") === "true",
          disabled: !takes(element),
        })),
      );
    return stopAmong(takesFocus) ?? stopAmong((card) => !card.disabled);
  });
  return {
    itemsRef,
    value,
    has: (item: unknown) => value() === item,
    disabled: () => props.disabled === true,
    name: () => props.name ?? generatedName,
    size: () => props.size,
    press: (item: RadioValue | undefined) =>
      untrack(() => {
        const asked = valueAsked(item, { readOnly: props.readOnly === true });
        if (asked === undefined) return;
        setValue(asked);
        if (isUsersKey && !controlled()) flush();
        props.onChange?.(asked);
      }),
    valueOfCard: (card: HTMLElement) =>
      untrack(() =>
        cards()
          .find(({ element }) => element === card)
          ?.value(),
      ),
    join: (valueOfTheCard: PlacedCard["value"]) => {
      let element: HTMLButtonElement | undefined;
      const watchState = createMutationObserver<HTMLButtonElement>(lookAgain, {
        attributeFilter: whatMovesTheTabStop,
      });
      const [watchSize, size] = createResizeObserver<HTMLButtonElement>({ box: "border-box" });
      onSettled(() => {
        if (element === undefined) return undefined;
        const joined = { element, size, value: valueOfTheCard };
        setCards((before) => [...before, joined]);
        return () => setCards((before) => before.filter((each) => each !== joined));
      });
      return {
        ref: (given: HTMLButtonElement) => {
          element = given;
          watchState(given);
          watchSize(given);
        },
        tabindex: () => {
          const stop = tabStop();
          return stop === undefined || stop.element === element ? 0 : -1;
        },
        pressByKey: (card: HTMLButtonElement, byTheUser: boolean) => {
          isUsersKey = byTheUser;
          try {
            card.click();
          } finally {
            isUsersKey = false;
          }
        },
        cards: () =>
          untrack(cards)
            .toSorted(inPageOrder)
            .map((each) => each.element),
      };
    },
  };
}
