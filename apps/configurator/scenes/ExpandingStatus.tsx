import { ExpandingStatus, type ExpandingStatusProps } from "@osechi/animated";

export function Demo(props: ExpandingStatusProps) {
  return (
    <ExpandingStatus {...props}>
      <ExpandingStatus.Target>Recording 0:42</ExpandingStatus.Target>
      <ExpandingStatus.Details>The meeting of Monday is recorded.</ExpandingStatus.Details>
    </ExpandingStatus>
  );
}
