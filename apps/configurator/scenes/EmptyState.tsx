import { Button, EmptyState, type EmptyStateProps } from "@osechi/core";

export function Demo(props: EmptyStateProps) {
  return (
    <EmptyState {...props}>
      <EmptyState.Actions>
        <Button>Refresh</Button>
      </EmptyState.Actions>
    </EmptyState>
  );
}
