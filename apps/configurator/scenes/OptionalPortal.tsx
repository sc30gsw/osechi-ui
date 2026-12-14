import { OptionalPortal, type OptionalPortalProps } from "@osechi/core";

export function Demo(props: OptionalPortalProps) {
  return (
    <OptionalPortal {...props}>
      <p>Shown in a node of the body, or in place</p>
    </OptionalPortal>
  );
}
