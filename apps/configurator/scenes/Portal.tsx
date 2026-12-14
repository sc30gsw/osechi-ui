import { Portal, type PortalProps } from "@osechi/core";

export function Demo(props: PortalProps) {
  return (
    <Portal {...props}>
      <p>Shown in a node of the body</p>
    </Portal>
  );
}
