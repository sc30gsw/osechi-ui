import { EmptyState, type EmptyStateDescriptionProps } from "@osechi/core";

export function Demo(props: EmptyStateDescriptionProps) {
  return (
    <EmptyState w="100%">
      <EmptyState.Title>No orders</EmptyState.Title>
      <EmptyState.Description {...props}>Your orders appear here.</EmptyState.Description>
    </EmptyState>
  );
}
