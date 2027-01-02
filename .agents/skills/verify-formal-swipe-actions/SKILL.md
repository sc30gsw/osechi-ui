---
name: verify-formal-swipe-actions
description: Model-checks with tla-ts, on a model in TypeScript that calls the kernel in packages/core/src/swipe-row-states.ts, which of two rows of a SwipeActions is open, which one leaves or is gone, where the focus is and what the app is asked, as rows are pulled, pressed and reached by keys, and as the app takes or refuses a request, opens, removes, makes again and brings back rows, and replays every step of the model's state graph against the built SwipeActions in the browser project. Use when a change edits SwipeActions, SwipeActions.Row, SwipeActions.Content, SwipeActions.Actions, SwipeActions.Action, packages/core/src/swipe-rows.ts, packages/core/src/swipe-row-states.ts, formal/swipe-actions or packages/core/tests/swipe-actions-model.browser.test.tsx.
---

# Verify formal swipe actions

## The promise

One row at most is open. A press on the open row only closes it, and a press on any other row reaches its content. A full pull, and a press on an action with `onRowLeaveEnd`, take the row away, and then the app runs that action: a row that the app removes is gone, and a row that it keeps or makes again from new data comes back. The focus is never on a row that is gone or on an action that is hidden. An app that refuses a request keeps what it holds.

`formal/swipe-actions/SwipeActions.tla.ts` is the model of that behaviour, and tla-ts checks its rules. It calls the kernel in `packages/core/src/swipe-row-states.ts`, so it cannot say one thing while the code does another. `packages/core/tests/swipe-actions-model.browser.test.tsx` ties the model to the built component: it takes every step from every state on a real page, and compares the open row, the rows that leave, the focus, the last request and what the app heard.

## Covered code

| Covered code | What this skill checks |
| --- | --- |
| `packages/core/src/swipe-row-states.ts` | The pure kernel: which row may be open, which one leaves, which press only closes, and where the focus goes from a row that is gone. |
| `packages/core/src/swipe-rows.ts`: `swipeRows` | The primitive that asks the app before a row opens or closes, which the browser replay drives through `SwipeActions`. |
| `packages/animated/src/SwipeActions.tsx`: `SwipeActions` | The held value, the end of a row that leaves, and the focus after a row goes. |
| `packages/animated/src/SwipeActionsRow.tsx`: `SwipeActionsRow` | The row that joins the list under its value, and leaves it. |
| `packages/animated/src/SwipeActionsContent.tsx`: `SwipeActionsContent` | The press that only closes. |
| `packages/animated/src/SwipeActionsAction.tsx`: `SwipeActionsAction` | The press on an action, which closes the row, or makes it leave when the action has `onRowLeaveEnd`. |
| `formal/swipe-actions` | The model `SwipeActions.tla.ts`, its chart setup `SwipeActions.chart.ts` and its view `SwipeActions.view.ts`. |
| `scripts/check-model.ts` | The command that checks each rule, and that the model reaches the starts, the states and the steps its `.chart.ts` gives. |
| `packages/core/tests/swipe-actions-model.browser.test.tsx` | The browser replay of every step of the graph. |

## Run it

```sh
node scripts/run-skill-checks.ts verify-formal-swipe-actions
```

## What holds

- A row that leaves shows no actions, also when the app asks for them.
- A row that the app puts back after a full pull is there again, and can be opened.
- An arrow key opens a row and moves the focus to its first action, and only when the app takes the request.
- Escape puts the focus on the row.
- The focus of a row that goes moves to the next row, else to the one before it, else to the list.

## Assumptions

- tla-ts, as the catalog in `pnpm-workspace.yaml` pins it and `scripts/formal/tlc.ts` runs it.
- The replay ends each transition by hand, so that a row leaves for as long as the model says.
- The replay sends the click that a browser sends after a pull.

## What this does not check

- A real finger, whose moves the browser may take for a scroll.
- The actions at the start of a row, right to left, a disabled row and how far a pull must go. `packages/core/spec/SwipeActions.ts` holds them.
- The motion, which `packages/core/spec/look/SwipeActions.ts` and the playground's drive hold.
