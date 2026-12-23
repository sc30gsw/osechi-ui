import { untrack } from "solid-js";
import { createBrowserValue } from "#/src/internal-browser-value.ts";
import { createBrowserCommand } from "#/src/internal-command.ts";
import type { BrowserValue } from "#/src/types.ts";

export type EyeDropperOpenOptions = {
  /** Closes the picker when it is aborted, which rejects the promise with its reason. */
  signal?: AbortSignal;
};

export type EyeDropperColor = {
  /** The picked colour, as `#rrggbb`. */
  sRGBHex: string;
};

export type EyeDropperReturn = {
  /** Whether the browser can pick a colour from the screen. */
  supported: BrowserValue<boolean>;
  /** Opens the browser's picker, and resolves with the colour the user picks. */
  open: (options?: EyeDropperOpenOptions) => Promise<EyeDropperColor | undefined>;
};

type EyeDropperClass = new () => {
  open: (options: EyeDropperOpenOptions) => Promise<EyeDropperColor>;
};

function isEyeDropperClass(value: unknown): value is EyeDropperClass {
  return typeof value === "function";
}

function eyeDropperOf(view: Window): EyeDropperClass | undefined {
  const found: unknown = Reflect.get(view, "EyeDropper");
  return isEyeDropperClass(found) && !view.navigator.userAgent.includes("OPR") ? found : undefined;
}

/**
 * Lets the user pick a colour from anywhere on the screen, with the browser's `EyeDropper`.
 *
 * `supported` is `false` on the server, in a browser without `EyeDropper`, and in Opera, which has
 * the class but counts as unsupported. `open` resolves with the colour, and rejects with the browser's error when
 * the user cancels, when `signal` is aborted, or when no user gesture asked for it. It resolves
 * with `undefined` and opens nothing where `supported` is `false`, during the server render, and
 * once the owner is disposed.
 *
 * ```tsx
 * const { supported, open } = createEyeDropper();
 * const pick = async () => props.onPick((await open())?.sRGBHex);
 * return <Show when={supported()}><button onClick={pick}>Pick a color</button></Show>;
 * ```
 */
export function createEyeDropper(): EyeDropperReturn {
  const supported = createBrowserValue<boolean>(
    (deliver) => deliver(eyeDropperOf(window) !== undefined),
    { loadingValue: false },
  );
  const open = createBrowserCommand(
    async (options: EyeDropperOpenOptions = {}): Promise<EyeDropperColor | undefined> => {
      const EyeDropper = untrack(supported) ? eyeDropperOf(window) : undefined;
      return EyeDropper && new EyeDropper().open(options);
    },
    () => Promise.resolve(undefined),
  );
  return { supported, open };
}
