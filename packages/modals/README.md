# @osechi/modals

Opens a modal from a function call. `src/index.ts` exports every function and type, and each one's doc comment says what it does. This page covers what the doc comments leave out.

## Quickstart

```tsx
import { createModals, ModalsProvider } from "@osechi/modals";

function DeleteButton() {
  const modals = createModals();
  const ask = () =>
    modals.openConfirmModal({
      label: "Delete this file?",
      children: () => <p>The file cannot be restored.</p>,
      onConfirm: () => removeFile(),
    });
  return <button onClick={ask}>Delete</button>;
}

<ModalsProvider labels={{ confirm: "Delete", cancel: "Keep it" }}>
  <DeleteButton />
</ModalsProvider>;
```

Code outside components calls the same functions from `modals`, such as `modals.open({ label: "Saved" })`. They reach every `ModalsProvider` on the page, run only in the browser, and do nothing before a provider has mounted.

## Content

Give `children`, `label` and a button's name as text or as a function that returns JSX. A function runs inside the provider, so what it renders reads the contexts around it and follows the signals it reads. JSX written without a function is created at the call, outside every provider, and is never disposed, so use a function for JSX that reads a signal. Other props are read once, at the call. `updateModal` changes them later.

Only the top modal's content is on the page. When another modal opens over it, its content is disposed, and it is made again when it shows again, so keep what a user typed outside it. Content that waits for its first data leaves its place empty, and content that loads again stays as it was. Neither keeps the modal from closing, and neither does a load that `onConfirm` starts in the app: the provider applies each open, update and close after the writes of the same tick. Wrap content that waits in a `Loading` of your own to show a fallback, and in an `Errored` when it can fail: an error that nothing catches stops the whole app. Give a button name that waits for data as a function too. In a test, await a microtask after an open, an update or a close before you look for the change. After a close, the dialog leaves the page later, so wait for it to go.

When a modal takes another's place, its content moves in from the end side over the same time as the modal takes to open, which the `duration` in its `transitionProps` sets. The content of the modal under it comes back from the start side. The content changes at once with a `duration` of 0, and for a user who prefers reduced motion.

## Registered modals

Register a component under a name, and open it with the props of its content:

```tsx
import { type ContextModalProps, ModalsProvider } from "@osechi/modals";

const registered = {
  greeting: (props: ContextModalProps<{ name: string }>) => <p>Hello, {props.innerProps.name}.</p>,
};

declare module "@osechi/modals" {
  interface OsechiModalsOverride {
    modals: typeof registered;
  }
}

<ModalsProvider modals={registered}>...</ModalsProvider>;
```

`openContextModal("greeting", { innerProps: { name: "Aya" } })` then takes only registered names and their props. `createModals().openContextModal` throws for a name the provider does not hold. `modals.openContextModal` does not throw: each provider without the name reports an error on `window`.

## Closing

- A close calls `onClose` once, then takes the modal out. A close that a handler asks for takes the modal out and calls no handler.
- `closeAll` calls each `onClose` from the top modal down, then takes every modal out, one that a handler opened meanwhile among them.
- When `onClose` throws, the modal stays open and the next close calls it again. The reference calls no handler after that.
- A modal closed in the tick that opened it still gets its `onClose`. The reference calls none.
- The confirm and cancel buttons have no name of their own. Give `labels` to the provider or to the modal, or assistive technology announces two buttons without a name.
