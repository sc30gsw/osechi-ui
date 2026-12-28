type Asked = number | readonly [from: number, to: number];

export type SliderDrag<Value extends Asked = number> = Value | "resting" | "pressed";

export type SliderSignal<Value extends Asked = number> =
  | { readonly name: "press" }
  | { readonly name: "drag"; readonly to: Value }
  | { readonly name: "key"; readonly to: Value }
  | { readonly name: "release" };

type SliderStep<Value extends Asked> = {
  readonly drag: SliderDrag<Value>;
  readonly change?: Value;
  readonly end?: Value;
};

export function afterSignal<Value extends Asked>(
  drag: SliderDrag<Value>,
  signal: SliderSignal<Value>,
  isOff: boolean,
): SliderStep<Value> {
  if (signal.name === "press") return { drag: "pressed" };
  if (signal.name === "release") {
    return isOff || drag === "resting" || drag === "pressed"
      ? { drag: "resting" }
      : { drag: "resting", end: drag };
  }
  if (isOff) return { drag };
  if (signal.name === "drag") return { drag: signal.to, change: signal.to };
  return { drag: drag === "resting" ? drag : signal.to, change: signal.to, end: signal.to };
}
