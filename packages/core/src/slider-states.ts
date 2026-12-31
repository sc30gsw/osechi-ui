export type SliderDrag = number | "resting" | "pressed";

export type SliderSignal =
  | { readonly name: "press" }
  | { readonly name: "drag"; readonly to: number }
  | { readonly name: "key"; readonly to: number }
  | { readonly name: "release" };

type SliderStep = {
  readonly drag: SliderDrag;
  readonly change?: number;
  readonly end?: number;
};

export function afterSignal(drag: SliderDrag, signal: SliderSignal, isOff: boolean): SliderStep {
  if (signal.name === "press") return { drag: "pressed" };
  if (signal.name === "release") {
    return isOff || typeof drag === "string" ? { drag: "resting" } : { drag: "resting", end: drag };
  }
  if (isOff) return { drag };
  if (signal.name === "drag") return { drag: signal.to, change: signal.to };
  return { drag: drag === "resting" ? drag : signal.to, change: signal.to, end: signal.to };
}
