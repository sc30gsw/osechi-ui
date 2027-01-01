export type Segment<Value> = { readonly value: Value; readonly disabled?: boolean };

export type SegmentSignal<Value> =
  | { readonly name: "press"; readonly to: Value; readonly readOnly: boolean }
  | { readonly name: "reset"; readonly first: Value | null; readonly controlled: boolean };

export type SegmentStep<Value> = {
  readonly held?: Value | null;
  readonly asked?: Value;
};

export function firstSegment<Value>(segments: readonly Segment<Value>[]): Value | null {
  return (segments.find(({ disabled }) => !disabled) ?? segments[0])?.value ?? null;
}

export function afterSegmentSignal<Value>(signal: SegmentSignal<Value>): SegmentStep<Value> {
  if (signal.name === "reset") return signal.controlled ? {} : { held: signal.first };
  return signal.readOnly ? {} : { held: signal.to, asked: signal.to };
}
