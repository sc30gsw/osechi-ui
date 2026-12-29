import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { children, type Component, Show } from "solid-js";
import { keepsTheFocus } from "#/src/keeps-the-focus.ts";
import { createFlip } from "#/src/flip.ts";
import { callHandler } from "#/src/call-handler.ts";
import { IconButton, type IconButtonProps } from "#/src/IconButton.tsx";
import { InputBase } from "#/src/InputBase.tsx";
import {
  inputFamily,
  type InputBaseOwnProps,
  type InputControlChildren,
} from "#/src/input-field-props.ts";
import type { InputFieldPart, InputWrapperPart } from "#/src/input-wrapper-context.ts";
import { isNamedSize } from "#/src/named-size.ts";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { passwordInputVariables } from "#/src/PasswordInput.variables.ts";
import { PasswordToggleIcon, type PasswordToggleIconProps } from "#/src/password-toggle-icon.tsx";
import { createShownValue } from "#/src/shown-value.ts";
import { stableClass, stableClassesLike } from "#/src/stable-class.ts";
import { rendersSomething } from "#/src/renders-something.ts";

const styles = stylex.create({
  root: {
    "--psi-button-size": {
      default: "1.625rem",
      '[data-size="xs"]': "1.5rem",
      '[data-size="md"]': "1.75rem",
      '[data-size="lg"]': "2rem",
      '[data-size="xl"]': "2.5rem",
    },
    "--psi-icon-size": {
      default: "1rem",
      '[data-size="xs"]': "0.875rem",
      '[data-size="md"]': "1.125rem",
      '[data-size="lg"]': "1.25rem",
      '[data-size="xl"]': "1.375rem",
    },
  },
  innerInput: {
    "::-ms-reveal": { display: "none" },
  },
  visibilityToggle: {
    display: { default: null, ":disabled": "none" },
    position: "relative",
    "::after": {
      content: '""',
      inset: "calc((var(--ai-size, var(--psi-button-size)) - var(--input-height)) / 2)",
      position: "absolute",
    },
  },
});

export type PasswordInputProps = ElementProps<
  "input",
  typeof styles,
  Omit<InputBaseOwnProps, "pointer"> &
    InputControlChildren<"input"> & {
      type?: never;
      /** What a password manager fills in or offers to save. Give `new-password` where the user chooses a password. */
      autocomplete?: JSX.InputHTMLAttributes<HTMLInputElement>["autocomplete"];
      /** Whether the password is shown as text. The app's `visible` stays the source of truth: `onVisibilityChange` asks for the other value. */
      visible?: boolean;
      /** Whether the password is shown as text at the start, when no `visible` is given. */
      defaultVisible?: boolean;
      /** Called with the value that a press of the toggle asks for. */
      onVisibilityChange?: (visible: boolean) => void;
      /** Draws the icon of the toggle, from `reveal`, which is true while the password is shown. */
      visibilityToggleIcon?: Component<PasswordToggleIconProps>;
      /** The props of the toggle, an `IconButton`. An `aria-label` here replaces the English one. A handler here runs before the toggle's own work, and `preventDefault` in `onClick` skips that work. */
      visibilityToggleButtonProps?: Omit<IconButtonProps, "children" | "component" | "renderRoot">;
      /** Whether the Tab key reaches the toggle. */
      visibilityToggleFocusable?: boolean;
    },
  InputWrapperPart | InputFieldPart
>;

type ToggleProps = { readonly color: "gray"; readonly variant: "subtle" } & Pick<
  IconButtonProps,
  "aria-label" | "disabled" | "radius" | "size" | "tabindex" | "unstyled"
>;

const ownToggle: Required<Pick<ToggleProps, "aria-label" | "color" | "size" | "variant">> = {
  "aria-label": "Toggle password visibility",
  color: "gray",
  size: "var(--psi-button-size)",
  variant: "subtle",
};

const defaults = defaultsOf<PasswordInputProps>(
  passwordInputVariables,
  inputFamily,
)({
  autocomplete: "current-password",
  rightSectionPointerEvents: "all",
  size: "sm",
  visibilityToggleFocusable: true,
});

function RightSection(props: { readonly given: JSX.Element; readonly toggle: JSX.Element }) {
  const given = children(() => props.given);
  return (
    <Show when={rendersSomething(given())} fallback={props.toggle}>
      {given()}
    </Show>
  );
}

export function PasswordInput(rawProps: PasswordInputProps) {
  const props = withDefaults(defaults, rawProps);
  const [visible, setVisible] = createShownValue({
    value: () => props.visible,
    defaultValue: () => props.defaultVisible,
    finalValue: false,
    onChange: (next) => props.onVisibilityChange?.(next),
  });
  const flip = createFlip(visible, setVisible);
  const toggle = () => (props.visibilityToggleButtonProps ?? {}) as Partial<ToggleProps>;
  const givenLength = () => (isNamedSize(props.size) ? undefined : props.size);
  const { root, part } = createParts(passwordInputVariables, styles, props, {
    drawnByComponents: ["visibilityToggle"],
    keep: [
      "children",
      "defaultVisible",
      "onVisibilityChange",
      "visibilityToggleButtonProps",
      "visibilityToggleFocusable",
      "visibilityToggleIcon",
      "visible",
    ],
    variables: { "psi-button-size": givenLength, "psi-icon-size": () => undefined },
    wraps: Object.keys(InputBase.classes),
  });
  return (
    <InputBase
      {...root}
      renderRoot={(control) => {
        const inner = part("innerInput", () => ({ class: control.class, style: control.style }));
        return <input {...control} {...inner} type={visible() ? "text" : "password"} />;
      }}
      size={props.size}
      variant={props.variant}
      rightSection={
        <RightSection
          given={props.rightSection}
          toggle={
            <IconButton
              {...part("visibilityToggle", () => props.visibilityToggleButtonProps)}
              aria-label={toggle()["aria-label"] ?? ownToggle["aria-label"]}
              color={toggle().color ?? ownToggle.color}
              variant={toggle().variant ?? ownToggle.variant}
              radius={toggle().radius ?? props.radius}
              size={toggle().size ?? ownToggle.size}
              disabled={toggle().disabled ?? props.disabled}
              unstyled={toggle().unstyled ?? props.unstyled}
              tabindex={toggle().tabindex ?? (props.visibilityToggleFocusable ? undefined : -1)}
              aria-pressed={visible() ? "true" : "false"}
              onMouseDown={keepsTheFocus(() => props.visibilityToggleButtonProps?.onMouseDown)}
              onClick={(event) => {
                callHandler(props.visibilityToggleButtonProps?.onClick, event);
                if (!event.defaultPrevented) flip();
              }}
            >
              <PasswordToggleIcon
                icon={props.visibilityToggleIcon}
                reveal={visible()}
                unstyled={props.unstyled}
              />
            </IconButton>
          }
        />
      }
    />
  );
}

PasswordInput.classes = {
  ...stableClassesLike("PasswordInput", InputBase.classes),
  innerInput: stableClass("PasswordInput", "innerInput"),
  visibilityToggle: stableClass("PasswordInput", "visibilityToggle"),
};
PasswordInput.extend = extend<PasswordInputProps>;
PasswordInput.withProps = withProps(PasswordInput);
