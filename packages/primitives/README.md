# @osechi/primitives

The reactive primitives of Osechi UI, for Solid 2.0. Each one holds a piece of state or behaviour, and renders nothing. An app can use them directly.

## Quickstart

From the repository root, with the Vite+ CLI (`vp`). Without a global `vp`, put `pnpm exec` in front of each command.

```bash
vp install
vp run -r build
```

```tsx
import { createUncontrolled } from "@osechi/primitives";

function Rating(props: {
  value?: number;
  defaultValue?: number;
  onChange?: (value: number) => void;
}) {
  const [value, setValue] = createUncontrolled({
    value: () => props.value,
    defaultValue: () => props.defaultValue,
    finalValue: 0,
    onChange: (next) => props.onChange?.(next),
  });
  return <button onClick={() => setValue(value() + 1)}>{value()}</button>;
}
```

Every value that changes is an accessor, so call it: `value()`. Commands, such as `setValue`, are plain functions, so destructuring what a primitive returns freezes no value.

- **Arguments.** The input a primitive follows, such as a value it remembers, is an accessor: pass `() => props.value`, not `props.value`. An option takes a value or an accessor (`MaybeAccessor`), and is read where it is used, so `() => props.max` stays live. A callback is read when it is called, so the latest one runs.
- **Owner.** Call a primitive under an owner: a component, `createRoot` or another primitive. Its state and its cleanup belong to that owner. Once the owner is gone, its commands do nothing.
- **Cleanups.** To call a command as a component leaves, return it from `onSettled`: `onSettled(() => returnFocus)`. In an `onCleanup` of the owner that called the primitive, a command that changes state, such as `close` of `createDisclosure`, does nothing. One that acts on the browser, such as `returnFocus`, still acts there when that `onCleanup` comes after the primitive, but Solid's development build throws when a listener the action reaches changes state. In an `onCleanup` of a scope below that owner, such as a child inside a `<Show>`, the development build refuses a command that changes state, as it refuses any setter, while the production build may run it and its callbacks.
- **Elements.** A primitive that works on an element returns a ref setter: `<div ref={[props.ref, trap]}>`.
- **Nesting.** Where an event reaches its handlers in a fixed order, the one that handles it prevents its default, and a later one ignores an event whose default is already prevented. Solid delegates `onKeyDown` to the root it renders into and runs the handlers from the innermost element out, so of two nested `getHotkeyHandler` handlers the inner one sees a key first, and `createHotkeys`, on `window` in the bubble phase, sees it after them all and leaves a key a widget handled. A focus trap handles Tab on `window` too, so it leaves a Tab that a widget inside handled, and of nested traps only the innermost one that holds focus moves it. A click or a script moves focus out of a trap freely. A click-outside region decides on its own, by containment alone: a press outside two regions calls both handlers, and a component whose child layer is portaled outside its element passes the layer's node through `nodes`.

`clamp`, `range`, `randomId`, `upperFirst`, `lowerFirst`, `shallowEqual` and `tabStopsIn` keep no state and need no owner. `createSignal(first, { equals: shallowEqual })` runs nothing again for a plain object or a list with the same values.

`src/index.ts` exports every primitive. Each one's doc comment, in `src/<file>.ts` and in your editor, says what it does and what it promises.
