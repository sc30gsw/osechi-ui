import type { JSX } from "@solidjs/web";
import { createMemo, untrack } from "solid-js";
import { agentRef } from "#/src/agent-fields.ts";
import {
  buttonFocusAttributes,
  type ButtonInteraction,
  decideButtonClick,
} from "#/src/button-states.ts";
import { callHandler } from "#/src/call-handler.ts";
import { button, createBehaviour } from "#/src/headless.ts";
import { isGiven } from "#/src/is-given.ts";
import { componentOf, givenUnder } from "#/src/parts.ts";

type ButtonRootProps = {
  readonly component?: unknown;
  readonly renderRoot?: unknown;
  readonly attributes?: { readonly root?: unknown };
  readonly type?: unknown;
  readonly onClick?: unknown;
  readonly "data-disabled"?: unknown;
};

type ButtonAttributes = Pick<
  JSX.ButtonHTMLAttributes<HTMLButtonElement>,
  "type" | "disabled" | "aria-disabled" | "aria-busy"
>;

export function isNativeButton(props: ButtonRootProps): boolean {
  return componentOf(props) === "button";
}

export function buttonType(props: ButtonRootProps): unknown {
  return isGiven(props.type) ? props.type : givenUnder(props.attributes?.root, "type");
}

type DataDisabled = string | number | true | undefined;

function givenDataDisabled(props: ButtonRootProps): DataDisabled {
  const given = isGiven(props["data-disabled"])
    ? props["data-disabled"]
    : givenUnder(props.attributes?.root, "data-disabled");
  if (given === undefined || given === false) return undefined;
  return (typeof given === "string" && given !== "") || typeof given === "number" ? given : true;
}

export function disabledMark(
  props: ButtonRootProps & { readonly disabled?: boolean },
): DataDisabled {
  return props.disabled ? true : givenDataDisabled(props);
}

export function buttonAttributes(
  props: ButtonRootProps,
  given: unknown,
  state: { disabled?: boolean; ariaDisabled?: boolean; ariaBusy?: boolean } = {},
): ButtonAttributes {
  const attributes: ButtonAttributes = {};
  if (isGiven(given)) attributes.type = given as ButtonAttributes["type"];
  else if (props.component === "button") attributes.type = "button";
  if (state.disabled) attributes.disabled = true;
  if (state.ariaDisabled) attributes["aria-disabled"] = "true";
  if (state.ariaBusy) attributes["aria-busy"] = "true";
  return attributes;
}

export const opensNoLinkWhile = (refused: () => boolean) => (event: MouseEvent) => {
  if (refused()) event.preventDefault();
};

export function createButtonBehaviour(
  props: ButtonRootProps,
  interaction: () => Pick<ButtonInteraction, "disabled" | "loading">,
) {
  const isOff = () => interaction().disabled || interaction().loading;
  const behaviour = createBehaviour(
    button,
    () => ({
      disabled: isOff(),
      focusableWhenDisabled: interaction().loading && !interaction().disabled,
    }),
    () => isNativeButton(props),
  );
  const tell = agentRef("button", { isOff });
  const ref =
    tell &&
    ((element: HTMLElement) => {
      if (!untrack(() => isNativeButton(props))) tell(element);
    });
  const onClick = (event: MouseEvent) => {
    if (decideButtonClick(interaction()).callsHandler) callHandler(props.onClick, event);
    else event.preventDefault();
  };
  const onAuxClick = opensNoLinkWhile(() => !decideButtonClick(interaction()).callsHandler);
  return {
    behaviour,
    owns: (key: PropertyKey) =>
      key === "onClick" ||
      key === "data-disabled" ||
      (interaction().loading && (key === "aria-disabled" || key === "aria-busy")),
    root: {
      slot: "root",
      own: { onClick, onAuxClick, ref },
      ours: ["aria-disabled", "data-disabled", "data-slot", "disabled", "type"],
    },
  } as const;
}

export function createLoadingButtonBehaviour(
  props: ButtonRootProps & { readonly disabled?: boolean; readonly loading?: boolean },
) {
  const interaction = createMemo(() => ({
    disabled: Boolean(props.disabled),
    dataDisabled: givenDataDisabled(props) !== undefined,
    loading: Boolean(props.loading),
  }));
  const focusAttrs = createMemo(() => buttonFocusAttributes(interaction()));
  return { ...createButtonBehaviour(props, interaction), focusAttrs };
}
