import { SwipeActions, type SwipeActionsContentProps } from "@osechi/animated";

export function Demo(props: SwipeActionsContentProps) {
  return (
    <SwipeActions rowDescription="Press the left or the right arrow for actions">
      <SwipeActions.Row value="ann">
        <SwipeActions.Content {...props}>A message from Ann</SwipeActions.Content>
        <SwipeActions.Actions side="end">
          <SwipeActions.Action color="red">Delete</SwipeActions.Action>
        </SwipeActions.Actions>
      </SwipeActions.Row>
    </SwipeActions>
  );
}
