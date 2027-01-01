import { flush, untrack } from "solid-js";
import type { RatingFieldHooks } from "#/src/agent-fields.ts";
import { createBehaviour, definePrimitive, rating as ratingOfTheSdk } from "#/src/headless.ts";
import { roundedRating } from "#/src/rating-scale.ts";

const button = definePrimitive({
  name: "button",
  state: () => ({}),
  api: () => ({}),
  slots: (slot) => ({ root: slot({}) }),
});

export function tellAgentOfButton() {
  return createBehaviour(button, () => ({})).refOf("root");
}

export function tellAgentOfRating({ rating, scale, clears, isOff, rate }: RatingFieldHooks) {
  const behaviour = createBehaviour(ratingOfTheSdk, () => ({
    value: Number(rating().toFixed(4)),
    max: scale().count,
    step: 1 / scale().fractions,
    disabled: isOff(),
    onValueChange: (asked, details) => {
      const wanted = roundedRating(asked ?? 0, scale());
      if (wanted > 0 || clears()) rate(wanted);
      flush();
      if (untrack(rating) !== wanted) details.cancel();
    },
  }));
  return behaviour.refOf("root");
}
