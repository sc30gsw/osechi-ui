import { EmptyState, type EmptyStateIndicatorProps } from "@osechi/core";

export function Demo(props: EmptyStateIndicatorProps) {
  return (
    <EmptyState w="100%">
      <EmptyState.Indicator {...props}>☕</EmptyState.Indicator>
      <EmptyState.Title>No orders</EmptyState.Title>
    </EmptyState>
  );
}
