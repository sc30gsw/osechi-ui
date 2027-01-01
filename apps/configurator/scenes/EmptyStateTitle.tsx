import { EmptyState, type EmptyStateTitleProps } from "@osechi/core";

export function Demo(props: EmptyStateTitleProps) {
  return (
    <EmptyState w="100%">
      <EmptyState.Title {...props}>No orders</EmptyState.Title>
      <EmptyState.Description>Your orders appear here.</EmptyState.Description>
    </EmptyState>
  );
}
