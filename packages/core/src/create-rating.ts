import { createSignal, onSettled, untrack } from "solid-js";
import { agentRef } from "#/src/agent-fields.ts";
import { afterFormReset } from "#/src/after-form-reset.ts";
import {
  ratingOfText,
  ratingScale,
  ratingText,
  roundedRating,
  starOf,
} from "#/src/rating-scale.ts";
import {
  afterRatingSignal,
  type RatingLook,
  type RatingSignal,
  type RatingStep,
} from "#/src/rating-states.ts";
import { createShownValue } from "#/src/shown-value.ts";

type RatingState = {
  readonly value?: number;
  readonly defaultValue?: number;
  readonly onChange?: (value: number) => void;
  readonly onHover?: (value: number) => void;
  readonly count: number;
  readonly fractions: number;
  readonly allowClear?: boolean;
  readonly disabled?: boolean;
  readonly readOnly?: boolean;
};

const unrated = 0;

const freshLook = (..._until: readonly unknown[]): RatingLook => ({});

export type RatingRadioEvents = {
  readonly onBlur: () => void;
  readonly onClick: () => void;
  readonly onKeyDown: (event: KeyboardEvent) => void;
  readonly onKeyUp: () => void;
  readonly onPointerDown: () => void;
  readonly onPointerEnter: (event: PointerEvent & { readonly currentTarget: Element }) => void;
};

export function createRating(props: RatingState) {
  let root: HTMLDivElement | undefined;
  let arrowIsDown = false;
  const [held, setHeld, controlled] = createShownValue<number>({
    value: () => props.value,
    defaultValue: () => props.defaultValue,
    finalValue: unrated,
  });
  const scale = () => ratingScale(props);
  const value = () => roundedRating(held(), scale());
  const [look, setLook] = createSignal<RatingLook>(() => freshLook(props.disabled, props.readOnly));
  const shown = () => look().previewed ?? value();

  const radios = () => [...(root?.querySelectorAll<HTMLInputElement>('input[type="radio"]') ?? [])];
  const showTheValueAgain = () => {
    const chosen = untrack(value);
    for (const radio of radios()) radio.checked = Number(radio.value) === chosen;
  };
  const take = (signal: RatingSignal) => {
    let step: RatingStep = { look: {} };
    setLook((before) => {
      step = afterRatingSignal(before, signal);
      return step.look;
    });
    const { hover, change } = step;
    if (hover !== undefined) props.onHover?.(hover);
    if (change === undefined) return;
    setHeld(change);
    props.onChange?.(change);
  };
  const ask = (to: number) =>
    take({ name: "ask", to, from: value(), clears: props.allowClear === true });

  const tellAgent = agentRef("entry", {
    component: "rating",
    value: () => ratingText(value()),
    limits: () => ({ min: unrated, max: scale().count }),
    isOff: () => Boolean(props.disabled || props.readOnly),
    enter: (text) => {
      const asked = ratingOfText(text, untrack(scale));
      const isTurnedOff = radios().every((radio) => radio.matches(":disabled"));
      if (asked === undefined || isTurnedOff) return false;
      if (asked === untrack(value)) return true;
      if (asked === unrated && !props.allowClear) return false;
      ask(asked);
      return true;
    },
  });

  afterFormReset(
    () => root,
    () => root?.closest("form"),
    () => {
      take({ name: "blur" });
      if (!controlled()) setHeld(props.defaultValue ?? unrated);
      setTimeout(showTheValueAgain);
    },
  );
  onSettled(() => {
    const pressed = Number(radios().find(({ checked }) => checked)?.value ?? value());
    if (controlled()) showTheValueAgain();
    else if (pressed !== value()) setHeld(pressed);
  });
  return {
    adopt: (element: HTMLDivElement) => {
      root = element;
      tellAgent?.(element);
    },
    scale,
    value,
    shown,
    isActive: (star: number) => look().previewed !== undefined && starOf(shown()) === star,
    leave: () => take({ name: "leave" }),
    eventsOf: (rating: () => number): RatingRadioEvents => ({
      onBlur: () => take({ name: "blur" }),
      onClick: () => {
        if (arrowIsDown) take({ name: "arrow", to: rating() });
        else ask(rating());
        setTimeout(showTheValueAgain);
      },
      onKeyDown: (event) => {
        arrowIsDown = event.key.startsWith("Arrow");
        if (event.key === " ") event.preventDefault();
        if ((event.key === " " || event.key === "Enter") && !event.repeat) ask(rating());
      },
      onKeyUp: () => {
        arrowIsDown = false;
      },
      onPointerDown: () => {
        arrowIsDown = false;
      },
      onPointerEnter: ({ currentTarget, pointerType }) => {
        if (pointerType === "touch" || currentTarget.matches(":disabled")) return;
        take({ name: "point", to: rating() });
      },
    }),
  };
}
