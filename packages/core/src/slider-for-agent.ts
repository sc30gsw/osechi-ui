import { untrack } from "solid-js";
import { agentRef } from "#/src/agent-fields.ts";
import type { Span } from "#/src/slider-values.ts";

type SliderForAgent = {
  readonly value: () => number;
  readonly reached: () => Span;
  readonly isOff: () => boolean;
  readonly nearestTo: (asked: number) => number | undefined;
  readonly move: (to: number) => void;
};

export function sliderForAgent(slider: SliderForAgent) {
  return agentRef("entry", {
    component: "slider",
    value: () => String(slider.value()),
    limits: () => {
      const { from, to } = slider.reached();
      return { min: from, max: to };
    },
    isOff: slider.isOff,
    enter: (text) =>
      untrack(() => {
        const asked = Number(text);
        const nearest = slider.nearestTo(asked);
        if (slider.isOff() || nearest === undefined) return false;
        if (nearest !== asked) throw new Error(`The nearest value is ${nearest}.`);
        if (asked !== slider.value()) slider.move(asked);
        return true;
      }),
  });
}
