import { createClipboard } from "@osechi/primitives";
import type { JSX } from "@solidjs/web";
import { merge, NotReadyError, omit, onCleanup, untrack } from "solid-js";
import { defaultsOf, extend, withDefaults, withProps } from "#/src/parts.ts";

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

const defaults = defaultsOf<CopyButtonProps>("CopyButton")({ timeout: 1000 });

function ifLoaded<T>(run: () => T): T | undefined {
  try {
    return untrack(run);
  } catch (error) {
    if (error instanceof NotReadyError) return undefined;
    throw error;
  }
}

/** @public */
export function CopyButton(rawProps: CopyButtonProps): JSX.Element {
  const props = withDefaults(defaults, rawProps);
  const whileLoading = withDefaults(defaults, {} as Partial<CopyButtonProps>);
  const { copied, copy } = createClipboard({
    timeout: () => ifLoaded(() => props.timeout) ?? whileLoading.timeout,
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
