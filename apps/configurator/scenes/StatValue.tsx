import { Stat, type StatValueProps } from "@osechi/core";

export function Demo(props: StatValueProps) {
  return (
    <Stat>
      <Stat.Value {...props} />
    </Stat>
  );
}
