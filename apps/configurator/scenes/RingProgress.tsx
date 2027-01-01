import { RingProgress } from "@osechi/core";

export function Demo(props: Partial<Parameters<typeof RingProgress>[0]>) {
  return (
    <RingProgress sections={[{ "aria-label": "Sencha", color: "green", value: 40 }]} {...props} />
  );
}
