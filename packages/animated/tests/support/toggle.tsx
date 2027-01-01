import { render } from "@solidjs/web";
import { type OsechiColorScheme, OsechiProvider, type OsechiProviderProps } from "@osechi/core";
import { flush } from "solid-js";
import { onTestFinished } from "vite-plus/test";
import type { JSX } from "@solidjs/web";

export const buttonName = "Dark mode";

export function mounted(
  view: () => JSX.Element,
  provider: Omit<OsechiProviderProps, "children" | "colorSchemeManager"> = {},
) {
  const host = document.body.appendChild(document.createElement("div"));
  const saved: OsechiColorScheme[] = [];
  const dispose = render(
    () => (
      <OsechiProvider
        defaultColorScheme="light"
        colorSchemeManager={{
          get: (fallback) => saved.at(-1) ?? fallback,
          set: (value) => saved.push(value),
          clear: () => undefined,
          subscribe: () => undefined,
          unsubscribe: () => undefined,
        }}
        getRootElement={() => host}
        {...provider}
      >
        {view()}
      </OsechiProvider>
    ),
    host,
  );
  const leave = () => {
    dispose();
    flush();
  };
  onTestFinished(() => {
    leave();
    host.remove();
  });
  flush();
  const button = host.querySelector(`[aria-label="${buttonName}"]`);
  if (!(button instanceof HTMLElement)) throw new Error("no toggle is on the page.");
  return {
    button,
    leave,
    saved,
    scheme: () => host.getAttribute("data-osechi-color-scheme"),
  };
}
