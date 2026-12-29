---
name: hydration-safe-code
description: Write Solid 2.0 code that renders the same on the server and in the browser. Know where each line runs, keep browser APIs in an effect function or onSettled, compute per-run values (Date.now, Math.random, ids, localStorage, locale and timezone output) once on the server or read them after hydration, avoid markup the browser rewrites, read hydration warnings, keep browser-only libraries off the server, and write primitives that hand core a real source (transparent client-only nodes, onSettled, ssrSource client) instead of gating on hydration. Use this skill whenever code touches window, document, localStorage, random or time values, generated ids or HTML nesting in a Solid 2.0 app with ssr true, when writing a reusable primitive or hook that reads browser state, or when a window is not defined error or a Hydration warning appears, even if the user does not mention hydration.
---

# Hydration-safe code

With `ssr: true`, the same components run on the server, then the browser claims the server HTML. Two things break this. A line that only works in one place (`window is not defined`), and a value that differs between the two (a `Hydration` warning).

## Where each line runs

| Code | Server | Browser |
| --- | --- | --- |
| Module scope | Once per process | Once per tab |
| Component body | Once per request | Once per component |
| Memo and effect compute function | Yes | Yes |
| Effect function (second argument of `createEffect`) | No | Yes |
| `onSettled` callback | No | Yes |
| Event handler | No | Yes |
| `"use server"` function body | Yes | No, the call is an HTTP request |

1. **Put browser-only work in an effect function or `onSettled`.**
2. **Never write a signal in the component body on the server.** The write is inert and dev warns `[SERVER_WRITE]`.

## Browser APIs

```tsx
// Avoid: runs on the server too
const compact = window.matchMedia('(max-width: 40rem)').matches;

// Prefer: seed with a server-safe value, read the browser after hydration
const [compact, setCompact] = createSignal(false);
onSettled(() => {
  const query = window.matchMedia('(max-width: 40rem)');
  setCompact(query.matches);
  const update = (e: MediaQueryListEvent) => setCompact(e.matches);
  query.addEventListener('change', update);
  return () => query.removeEventListener('change', update);
});
```

- A helper with no owner may guard with `isServer` from `@solidjs/web`. It stops the crash. It does not make the renders agree, so never use it in JSX that decides which elements exist.
- Never branch on hydration state, such as `isHydrating()` or `if (hydrating) createEffect(...)`. The branch freezes what the first run decided, and readers that claim server HTML later in a stream see the wrong value. Seed with the server value and write the browser value from `onSettled`.
- A component that cannot be made safe goes behind `clientOnly`. See `components-jsx`.

## Values that differ between server and client

`Date.now()`, `Math.random()`, `crypto.randomUUID()`, `localStorage`, `navigator.language` and locale or timezone formatting each give two answers. When the value decides which elements exist, hydration fails.

1. **Compute it once on the server and pass it down as data**, such as a field on the server function result.
2. **Or render a server-safe value first and read the browser value in `onSettled`.** A countdown starts from a `serverNow` prop and begins its interval after hydration.
3. **Use `createUniqueId()` for ids.** It derives the id from the owner tree on both sides. Call it during setup. A counter or `Math.random()` gives a `<label for>` that points at another id.
4. **Pin locale and timezone** on formatters used in render (`Intl.DateTimeFormat('en-US', { timeZone: 'UTC' })`), or format after hydration.
5. **Move data the server needs into a cookie or the session.** `localStorage` data fills in only after hydration, so the first frame shows the empty seed.

Text is not compared during hydration. A different `Date.now()` in text fires no warning and the server text stays. Differences in structure (`Show`, list length) fail.

## Markup the browser rewrites

The parser changes some HTML before the client sees it: `<div>` inside `<p>` closes the paragraph, `<tr>` directly in `<table>` gains a `<tbody>`, and `<a>` inside `<a>` ends the outer link.

```tsx
// Avoid
<p class="description"><div class="badge" /></p>
// Prefer
<div class="description"><div class="badge" /><p>{text}</p></div>
```

The compiler fails the build with `The HTML provided is malformed` when the nesting is inside one template. It cannot see nesting across components. If a warning names an element whose parent in the Elements panel differs from the JSX, check for a `<p>` or `<table>` wrapped around a child component.

## Reading hydration warnings

- `Hydration structure mismatch: expected <X> as first child of` is a walk inside one template that found another node. Look for rewritten markup.
- `Hydration tag mismatch for key "...": expected <X> but found` means the two sides picked different elements at one position. Look for a conditional that chose another branch.
- `Hydration key miss for "...": no server-rendered element carries this key` means the browser rendered an element the server did not. Look for a browser-only branch or a per-run value.
- `Hydration completed with N unclaimed server-rendered node(s):` is the reverse. The server rendered something the browser did not.

## Third-party code

A library that reads `window` at import fails before any component runs. Wrap the component in `clientOnly`, or import the library inside `onSettled`. Never import a browser-only library from a module the server loads.

## Writing a primitive or hook

A reusable function that reads browser state hands core a real reactive source. Core snapshots the server value and replays it to the readers that claim server HTML. The caller never needs to know about hydration.

1. **Create shared nodes on both sides, before any `isServer` guard.** Signals, memos read in JSX, `onSettled` and `createUniqueId` take hydration ids on the server and in the browser, so both sides must create them in the same order.
2. **Create client-only nodes after `if (isServer) return ...`, with `{ transparent: true }`.** Listeners, observers, timers and effects that touch the DOM have no server counterpart. A transparent node takes no hydration id, so later siblings keep theirs. Outside hydration the option does nothing.
3. **Start a signal at the server value and write the live value from `onSettled`.** Or use a memo with `ssrSource: 'client'` and a `loadingValue`: the server and the claiming client render `loadingValue`, and the compute runs once hydration is done.
4. **Return the real signal or memo.** Do not copy a memo's value onto another function with `Object.assign`.
5. **Make a value that can change an accessor.** A plain `boolean` returned from the call cannot be the server value and then the client value. Use a plain value only for a capability check that is never rendered.

```ts
import { isServer } from '@solidjs/web';
import { createEffect, createSignal, onSettled, type Accessor } from 'solid-js';

export function createElementWidth(target: Accessor<HTMLElement | undefined>): Accessor<number> {
  // Shared: both sides create these
  const [width, setWidth] = createSignal(0);
  onSettled(() => {
    const el = target();
    if (el) setWidth(el.offsetWidth);
  });
  if (isServer) return width;

  // Client-only: no hydration id
  createEffect(
    target,
    el => {
      if (!el) return;
      const observer = new ResizeObserver(() => setWidth(el.offsetWidth));
      observer.observe(el);
      return () => observer.disconnect();
    },
    { transparent: true },
  );
  return width;
}
```

```ts
import { createMemo } from 'solid-js';

const language = createMemo(() => navigator.language, {
  ssrSource: 'client',
  loadingValue: 'en-US',
});
```

### Module-level sources

A source created at module scope may already be live before `hydrate()` runs. Keep one shared subscription and give each caller its own view: a signal that starts at the server value and an `onSettled` that subscribes it.

```ts
import { isServer } from '@solidjs/web';
import { createSignal, onSettled, type Accessor } from 'solid-js';

// One pair of window listeners for the whole app
const setters = new Set<(online: boolean) => void>();
if (!isServer) {
  const notify = () => {
    for (const set of setters) set(navigator.onLine);
  };
  window.addEventListener('online', notify);
  window.addEventListener('offline', notify);
}

export function useOnline(): Accessor<boolean> {
  const [online, setOnline] = createSignal(true);
  onSettled(() => {
    setOnline(navigator.onLine);
    setters.add(setOnline);
    return () => setters.delete(setOnline);
  });
  return online;
}
```

Never export hydration helpers from a primitive library, and never put hydration rules in its README. If a primitive needs one, its API is wrong.

## Never cache a promise made in a computation

During hydration, compute functions run with stand-in promises. A cached one never settles. Cache resolved values, or start the load outside the computation. See `reactivity`.

## Related

- `components-jsx` covers `clientOnly` and `lazy`.
- `ssr-safe-state` covers module-level state and per-request data.
- `reactivity` covers async computations and promises.
- `app-setup` covers `ssr: true` and render modes.
- `node_modules/solid-js/skills/reactivity-diagnostics/SKILL.md` maps each diagnostic code to its fix.
