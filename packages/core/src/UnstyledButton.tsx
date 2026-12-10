import * as stylex from "@stylexjs/stylex";
import { dynamic, type JSX, type ValidComponent } from "@solidjs/web";
import { createButtonBehaviour } from "#/src/headless.ts";
import {
  createParts,
  defaultsOf,
  extend,
  type PolymorphicProps,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { primaryColors } from "#/src/primary-colors.stylex.ts";
import { tokens } from "#/src/tokens.stylex.ts";

const styles = stylex.create({
  root: {
    WebkitTapHighlightColor: "transparent",
    appearance: "none",
    backgroundColor: "transparent",
    borderStyle: "none",
    borderWidth: 0,
    color: "inherit",
    cursor: "pointer",
    fontFamily: "inherit",
    fontSize: tokens["--osechi-font-size-md"],
    outlineColor: primaryColors["6"],
    outlineOffset: "0.125rem",
    outlineStyle: {
      default: "none",
      ":focus-visible": "solid",
    },
    outlineWidth: "0.125rem",
    padding: 0,
    textAlign: "start",
    textDecoration: "none",
    touchAction: "manipulation",
  },
});

export type UnstyledButtonProps<T extends ValidComponent = "button"> = PolymorphicProps<
  T,
  typeof styles,
  { children?: JSX.Element }
>;

const formTypes = ["button", "submit", "reset"] as const;

function formTypeOf(given: unknown): (typeof formTypes)[number] | undefined {
  return formTypes.find((type) => type === given);
}

const defaults = defaultsOf<UnstyledButtonProps>("UnstyledButton")({ component: "button" });

export function UnstyledButton<T extends ValidComponent = "button">(
  props: UnstyledButtonProps<T>,
): JSX.Element;
export function UnstyledButton(props: UnstyledButtonProps): JSX.Element;
export function UnstyledButton<T extends ValidComponent = "button">(
  rawProps: UnstyledButtonProps<T>,
) {
  const props = withDefaults(defaults, rawProps);
  const native = () => props.renderRoot === undefined && props.component === "button";
  const behaviour = createButtonBehaviour(native, () => ({
    type: formTypeOf("type" in props ? props.type : undefined),
  }));
  const { root } = behaviour.bind(
    createParts("UnstyledButton", styles, props, { keep: ["children"] }),
    { root: { slot: "root" } },
  );
  const Root = dynamic(() => props.renderRoot ?? props.component);
  return (
    <Root
      {...root}
      {...(native() && !("type" in root && root.type !== undefined) ? { type: "button" } : {})}
    >
      {props.children}
    </Root>
  );
}

UnstyledButton.extend = extend<UnstyledButtonProps>;
const generic: <T extends ValidComponent = "button">(props: UnstyledButtonProps<T>) => JSX.Element =
  UnstyledButton;
UnstyledButton.withProps = withProps(generic);
