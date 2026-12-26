import {
  createMutationObserver,
  createResizeObserver,
  createUncontrolled,
} from "@osechi/primitives";
import { createMemo, createSignal, createUniqueId, onSettled, untrack } from "solid-js";
import { takesFocus } from "#/src/radio-arrows.ts";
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

const whatMovesTheTabStop = ["aria-checked", "class", "disabled", "hidden", "inert", "style"];

const inPageOrder = (one: Element, other: Element) =>
  one.compareDocumentPosition(other) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;

export function createRadioGroup(props: RadioGroupState) {
  const generatedName = createUniqueId();
  const [value, setValue] = createUncontrolled<RadioValue | null>({
    value: () => props.value,
    finalValue: () => (props.defaultValue === undefined ? "" : props.defaultValue),
  });
  const [cards, setCards] = createSignal<readonly HTMLButtonElement[]>([]);
  const lookAgain = () => setCards((before) => [...before]);
  const watchPage = createMutationObserver<HTMLDivElement>(lookAgain, {
    attributeFilter: whatMovesTheTabStop,
    childList: true,
    subtree: true,
  });
  const [watchSize, rect] = createResizeObserver<HTMLDivElement>();
  const tabStop = createMemo(() => {
    rect();
    return tabStopOf(
      cards()
        .toSorted(inPageOrder)
        .map((element) => ({
          element,
          checked: element.getAttribute("aria-checked") === "true",
          disabled: !takesFocus(element),
        })),
    );
  });
  return {
    itemsRef: (element: HTMLDivElement) => {
      watchPage(element);
      watchSize(element);
    },
    has: (item: unknown) => value() === item,
    disabled: () => props.disabled === true,
    name: () => props.name ?? generatedName,
    size: () => props.size,
    press: (item: RadioValue) =>
      untrack(() => {
        const asked = valueAsked(item, { readOnly: props.readOnly === true });
        if (asked === undefined) return;
        setValue(asked);
        props.onChange?.(asked);
      }),
    join: () => {
      let element: HTMLButtonElement | undefined;
      onSettled(() => {
        if (element === undefined) return undefined;
        const joined = element;
        setCards((before) => [...before, joined]);
        return () => setCards((before) => before.filter((each) => each !== joined));
      });
      return {
        ref: (given: HTMLButtonElement) => {
          element = given;
        },
        tabindex: () => {
          const stop = tabStop();
          return stop === undefined || stop.element === element ? 0 : -1;
        },
        cards: () => untrack(cards).toSorted(inPageOrder),
      };
    },
  };
}
