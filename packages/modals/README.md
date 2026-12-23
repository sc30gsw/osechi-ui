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

Give `children`, `label` and a button's name as text or as a function that returns JSX. A function runs inside the provider, so what it renders reads the contexts around it and follows the signals it reads. JSX written without a function is created at the call, outside every provider.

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

`openContextModal("greeting", { innerProps: { name: "Aya" } })` then takes only registered names and their props. It throws for a name the provider does not hold.

## Closing

- A close calls `onClose` once, then takes the modal out. A close that a handler asks for takes the modal out and calls no handler.
- `closeAll` calls each `onClose` from the top modal down.
- When `onClose` throws, the modal stays open and the next close calls it again. The reference calls no handler after that.
- A modal closed in the tick that opened it still gets its `onClose`. The reference calls none.
- The confirm and cancel buttons have no name of their own. Give `labels` to the provider or to the modal, or assistive technology announces two buttons without a name.
