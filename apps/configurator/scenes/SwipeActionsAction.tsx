import { SwipeActions, type SwipeActionsActionProps } from "@osechi/animated";

export function Demo(props: SwipeActionsActionProps) {
  return (
    <SwipeActions
      rowDescription="Press the left or the right arrow for actions"
      defaultOpened={{ value: "ann", side: "end" }}
    >
      <SwipeActions.Row value="ann">
        <SwipeActions.Content p="md">A message from Ann</SwipeActions.Content>
        <SwipeActions.Actions side="end">
          <SwipeActions.Action {...props}>Delete</SwipeActions.Action>
        </SwipeActions.Actions>
      </SwipeActions.Row>
    </SwipeActions>
  );
}
