import { SwipeActions, type SwipeActionsProps } from "@osechi/animated";

export function Demo(props: SwipeActionsProps) {
  return (
    <SwipeActions {...props}>
      <SwipeActions.Row value="ann">
        <SwipeActions.Content p="md">A message from Ann</SwipeActions.Content>
        <SwipeActions.Actions side="end">
          <SwipeActions.Action color="gray">Mute</SwipeActions.Action>
          <SwipeActions.Action color="red">Delete</SwipeActions.Action>
        </SwipeActions.Actions>
      </SwipeActions.Row>
      <SwipeActions.Row value="ben">
        <SwipeActions.Content p="md">A message from Ben</SwipeActions.Content>
        <SwipeActions.Actions side="end">
          <SwipeActions.Action color="red">Delete</SwipeActions.Action>
        </SwipeActions.Actions>
      </SwipeActions.Row>
    </SwipeActions>
  );
}
