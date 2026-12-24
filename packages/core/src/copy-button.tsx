import { createClipboard } from "@osechi/primitives";
import type { JSX } from "@solidjs/web";
import { createMemo, merge, omit, untrack } from "solid-js";
import { defaultsOf, extend, withDefaults, withProps } from "#/src/parts.ts";

/** @public */
export type CopyButtonProps = {
  /** Renders the control: call `copy` from its click handler, and read `copied()` in its JSX. It runs once, so the control stays the same element and keeps focus while `copied` changes. */
  children: (payload: { copied: () => boolean; copy: () => void }) => JSX.Element;
  /** The text that `copy` writes to the clipboard. */
  value: string;
  /** How long `copied` stays `true` after a copy, in milliseconds. */
  timeout?: number;
};

const defaults = defaultsOf<CopyButtonProps>("CopyButton")({ timeout: 1000 });

/** @public */
export function CopyButton(rawProps: CopyButtonProps): JSX.Element {
  const props = withDefaults(defaults, rawProps);
  const { copied, copy } = createClipboard({ timeout: () => props.timeout });
  const payload = merge(
    { copied, copy: () => copy(props.value) },
    omit(props, "children", "timeout", "value"),
  );
  const control = createMemo(() => {
    const render = props.children;
    return untrack(() => render(payload));
  });
  return <>{control()}</>;
}

CopyButton.extend = extend<CopyButtonProps>;
CopyButton.withProps = withProps(CopyButton);
