import { RingProgress, type RingProgressProps } from "@osechi/core";

export function Demo(props: Partial<RingProgressProps>) {
  return (
    <RingProgress sections={[{ "aria-label": "Sencha", color: "green", value: 40 }]} {...props} />
  );
}
