import { Stat, type StatLabelProps } from "@osechi/core";

export function Demo(props: StatLabelProps) {
  return (
    <Stat>
      <Stat.Label {...props}>Revenue</Stat.Label>
    </Stat>
  );
}
