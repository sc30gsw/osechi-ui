import { SwipeActions, type SwipeActionsActionsProps } from "@osechi/animated";

export function Demo(props: SwipeActionsActionsProps) {
  return (
    <SwipeActions
      rowDescription="Press the left or the right arrow for actions"
      opened={{ value: "ann", side: props.side }}
    >
      <SwipeActions.Row value="ann">
        <SwipeActions.Content p="md">A message from Ann</SwipeActions.Content>
        <SwipeActions.Actions {...props}>
          <SwipeActions.Action color="red">Delete</SwipeActions.Action>
        </SwipeActions.Actions>
      </SwipeActions.Row>
    </SwipeActions>
  );
}
