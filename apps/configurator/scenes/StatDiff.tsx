import { Stat, type StatDiffProps } from "@osechi/core";

export function Demo(props: StatDiffProps) {
  return (
    <Stat>
      <Stat.Diff {...props} />
    </Stat>
  );
}
