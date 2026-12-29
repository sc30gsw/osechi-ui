import { Stat, type StatIconProps } from "@osechi/core";

export function Demo(props: StatIconProps) {
  return (
    <Stat>
      <Stat.Icon {...props}>★</Stat.Icon>
    </Stat>
  );
}
