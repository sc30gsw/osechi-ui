import { SwipeActions, type SwipeActionsRowProps } from "@osechi/animated";

export function Demo(props: SwipeActionsRowProps) {
  return (
    <SwipeActions rowDescription="Press the left or the right arrow for actions">
      <SwipeActions.Row {...props}>
        <SwipeActions.Content p="md">A message from Ann</SwipeActions.Content>
        <SwipeActions.Actions side="end">
          <SwipeActions.Action color="red">Delete</SwipeActions.Action>
        </SwipeActions.Actions>
      </SwipeActions.Row>
    </SwipeActions>
  );
}
