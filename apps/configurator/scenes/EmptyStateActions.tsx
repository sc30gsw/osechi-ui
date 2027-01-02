import { Button, EmptyState, type EmptyStateActionsProps } from "@osechi/core";

export function Demo(props: EmptyStateActionsProps) {
  return (
    <EmptyState w="100%">
      <EmptyState.Title>No orders</EmptyState.Title>
      <EmptyState.Actions {...props}>
        <Button>Refresh</Button>
      </EmptyState.Actions>
    </EmptyState>
  );
}
