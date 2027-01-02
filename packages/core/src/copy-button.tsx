import { createClipboard } from "@osechi/primitives";
import type { JSX } from "@solidjs/web";
import { merge, omit, onCleanup, untrack } from "solid-js";
import { ifLoaded } from "#/src/if-loaded.ts";
import { defaultsWithoutLook, extend, withDefaults, withProps } from "#/src/parts.ts";

/** @public */
export type CopyButtonProps = {
  /**
   * Renders the control from `copied`, an accessor, and `copy`. It does not run again when `copied`
   * changes, so read `copied()` in its JSX, and put a condition at the root of what it returns in a
   * fragment or a `<Show>`. Destructure the payload, or call `copy` in a function of your own.
   */
  children: (payload: { copied: () => boolean; copy: () => void }) => JSX.Element;
  /** The text that `copy` writes to the clipboard. */
  value: string;
  /** How long `copied` stays `true` after a copy, in milliseconds. */
  timeout?: number;
};

const defaultTimeout = 1000;

const defaults = defaultsWithoutLook<CopyButtonProps>("CopyButton")({ timeout: defaultTimeout });

/** @public */
export function CopyButton(rawProps: CopyButtonProps): JSX.Element {
  const props = withDefaults(defaults, rawProps);
  const { copied, copy } = createClipboard({
    timeout: () => ifLoaded(() => props.timeout) ?? defaultTimeout,
  });
  const owner = { live: true };
  onCleanup(() => {
    owner.live = false;
  });
  const payload = merge(
    {
      copied,
      copy: () => {
        if (owner.live) ifLoaded(() => copy(props.value));
      },
    },
    omit(props, "children", "timeout", "value"),
  );
  const control = () => {
    const render = props.children;
    return untrack(() => render(payload));
  };
  return <>{control()}</>;
}

CopyButton.extend = extend<CopyButtonProps>;
CopyButton.withProps = withProps(CopyButton);
