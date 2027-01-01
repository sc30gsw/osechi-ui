import { ExpandingStatus, type ExpandingStatusTargetProps } from "@osechi/animated";

export function Demo(props: ExpandingStatusTargetProps) {
  return (
    <ExpandingStatus>
      <ExpandingStatus.Target {...props}>Recording 0:42</ExpandingStatus.Target>
      <ExpandingStatus.Details>The meeting of Monday is recorded.</ExpandingStatus.Details>
    </ExpandingStatus>
  );
}
