import type { JSX } from "@solidjs/web";
import { createSignal, createUniqueId, useContext } from "solid-js";
import { sizeMod } from "#/src/box-mod.ts";
import {
  buttonAttributes,
  buttonType,
  isNativeButton,
  opensNoLinkWhile,
} from "#/src/button-behaviour.ts";
import { callHandler } from "#/src/call-handler.ts";
import { ifLoaded } from "#/src/if-loaded.ts";
import { type ToolbarContextValue, ToolbarJoins } from "#/src/toolbar-context.ts";

type DrawnAs = Parameters<typeof isNativeButton>[0];

type ToggleRootProps = {
  readonly autoWidth?: boolean;
  readonly onClick?: unknown;
};

type ToggleRules = {
  readonly drawnAs: DrawnAs;
  readonly active: () => boolean | undefined;
  readonly disabled: () => boolean;
  readonly press?: () => void;
};

const ownKeys: ReadonlySet<PropertyKey> = new Set([
  "aria-disabled",
  "aria-pressed",
  "data-active",
  "data-auto-width",
  "data-disabled",
  "disabled",
  "onClick",
  "tabindex",
]);

export function createToolbarToggle(
  toolbar: ToolbarContextValue,
  props: ToggleRootProps,
  { drawnAs, active, disabled: isGivenDisabled, press }: ToggleRules,
) {
  const joins = useContext(ToolbarJoins);
  const key = createUniqueId();
  const [isButton, setIsButton] = createSignal<boolean | undefined>(undefined, {
    ownedWrite: true,
  });
  const disabled = () =>
    isGivenDisabled() ||
    ((isButton() ?? isNativeButton(drawnAs)) && toolbar.isInDisabledFieldset());
  const refuses = () => ifLoaded(disabled) ?? true;
  const onClick = (event: MouseEvent) => {
    if (refuses()) {
      event.preventDefault();
      return;
    }
    press?.();
    callHandler(
      ifLoaded(() => props.onClick),
      event,
    );
  };
  const tellWhetherButton = (element: Element) => {
    setIsButton(element.localName === "button");
  };
  const stopFocusWhileDisabled = (element: Element) => {
    element.addEventListener(
      "focus",
      (event) => {
        if (refuses()) event.stopImmediatePropagation();
      },
      true,
    );
  };
  return {
    behaviour: toolbar.behaviour,
    options: {
      owns: (name: PropertyKey) => ownKeys.has(name),
      mod: () => [
        sizeMod(toolbar.size()),
        {
          "toolbar-toggle": true,
          active: active() === true,
          "auto-width": props.autoWidth === true,
          disabled: disabled(),
          joined: joins ? toolbar.orientation() : undefined,
        },
      ],
      isPressable: () => !disabled(),
      carried: toolbar.carried({ root: "toggle" }),
    },
    root: {
      slot: "button",
      props: () => ({ id: key, disabled: disabled(), focusableWhenDisabled: false }),
      own: {
        onClick,
        onAuxClick: opensNoLinkWhile(refuses),
        ref: [tellWhetherButton, stopFocusWhileDisabled],
      },
      ours: ["aria-disabled", "data-disabled", "data-orientation", "data-slot", "disabled", "type"],
    },
    attributes: (stop: JSX.HTMLAttributes<HTMLElement>["tabindex"]) => {
      const pressed = active();
      return {
        ...buttonAttributes(drawnAs, buttonType(drawnAs), {
          disabled: disabled() && isNativeButton(drawnAs),
          ariaDisabled: disabled(),
        }),
        "aria-pressed": pressed === undefined ? undefined : pressed ? "true" : "false",
        tabindex: disabled() ? -1 : stop,
      } as const;
    },
  } as const;
}
