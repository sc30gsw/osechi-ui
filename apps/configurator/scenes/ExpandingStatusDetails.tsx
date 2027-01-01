import { ExpandingStatus, type ExpandingStatusDetailsProps } from "@osechi/animated";

export function Demo(props: ExpandingStatusDetailsProps) {
  return (
    <ExpandingStatus defaultOpened>
      <ExpandingStatus.Target>Recording 0:42</ExpandingStatus.Target>
      <ExpandingStatus.Details {...props}>
        The meeting of Monday is recorded.
      </ExpandingStatus.Details>
    </ExpandingStatus>
  );
}
