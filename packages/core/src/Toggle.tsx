import * as stylex from "@stylexjs/stylex";
import { dynamic, type JSX, type ValidComponent } from "@solidjs/web";
import { flush, untrack } from "solid-js";
import { createShownValue } from "#/src/shown-value.ts";
import { sizeMod } from "#/src/box-mod.ts";
import {
  buttonAttributes,
  buttonType,
  isNativeButton,
  opensNoLinkWhile,
} from "#/src/button-behaviour.ts";
import { callHandler } from "#/src/call-handler.ts";
import type { ColorOption, ColorProps } from "#/src/colors.ts";
import { defaultRadius } from "#/src/default-radius.stylex.ts";
import { createBehaviour, toggle } from "#/src/headless.ts";
import { ifLoaded } from "#/src/if-loaded.ts";
import { isGiven } from "#/src/is-given.ts";
import {
  createParts,
  defaultsOf,
  extend,
  givenUnder,
  type PolymorphicProps,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { withSharedLook } from "#/src/shared-look.ts";
import { stableClass } from "#/src/stable-class.ts";
import type { VariableProp } from "#/src/style-props.ts";
import { targetSize } from "#/src/target-size.stylex.ts";
import { toggleLook, type ToggleVariant, variantsOfToggle } from "#/src/toggle-look.ts";
import { toggleVariables } from "#/src/Toggle.variables.ts";
import { tokens } from "#/src/tokens.stylex.ts";
import { variantColors } from "#/src/variant-colors.stylex.ts";

const own = stylex.create({
  root: {
    "--toggle-active-bg": variantColors.background,
    "--toggle-active-color": variantColors.color,
    "--toggle-active-hover": variantColors.hover,
    "--toggle-size": tokens["--osechi-control-height-sm"],
    borderRadius: `var(--toggle-radius, var(${defaultRadius.property}, ${tokens["--osechi-radius-3xl"]}))`,
    minHeight: `max(${targetSize.minimum}, var(--toggle-size))`,
    minWidth: `max(${targetSize.minimum}, var(--toggle-size))`,
    transform: {
      default: null,
      ":active:not([data-disabled])": "scale(0.97)",
      '[data-size="xs"]:active:not([data-disabled])': "scale(0.98)",
      '[data-size="md"]:active:not([data-disabled])': "scale(0.96)",
    },
  },
});

const styles = withSharedLook(toggleLook, own);

export type ToggleProps<T extends ValidComponent = "button"> = PolymorphicProps<
  T,
  typeof styles,
  ColorProps<ToggleVariant> & {
    /** Whether it is on. Giving it makes the Toggle controlled: it changes only when `active` does. Giving `undefined` again makes it uncontrolled, with the state it last had while uncontrolled, or `defaultActive`. The state is in `aria-pressed`, which only a button may carry, so give a root that is a link `role="button"`, and turn it over on Space yourself. */
    active?: boolean;
    defaultActive?: boolean;
    /** Called with the state a press or an agent asks for; on a press, before `onClick`. */
    onActiveChange?: (active: boolean) => void;
    /** Takes no press and leaves the tab order. */
    disabled?: boolean;
    /** The width and the height. A key of the `control-height` scale is as high as a `Button` of that size, `sm` when unset. A number is a number of pixels, and one below 24 gives 24. */
    size?: VariableProp<typeof toggleVariables, "toggle-size">;
    radius?: VariableProp<typeof toggleVariables, "toggle-radius">;
    /** As wide as its content instead of square. */
    autoWidth?: boolean;
    /** An icon has no text, so name a Toggle that holds only an icon with `aria-label`. */
    children?: JSX.Element;
  }
>;

const unlistedVariant = "light";
const defaults = defaultsOf<ToggleProps>(toggleVariables)({
  component: "button",
  variant: unlistedVariant,
});

const stateKeys: ReadonlySet<PropertyKey> = new Set([
  "onClick",
  "aria-disabled",
  "aria-pressed",
  "data-active",
  "data-auto-width",
  "data-disabled",
  "disabled",
  "tabindex",
]);

function tabIndexOf({ attributes, disabled, tabindex }: ToggleProps): { tabindex?: unknown } {
  if (disabled) return { tabindex: -1 };
  const given = isGiven(tabindex) ? tabindex : givenUnder(attributes?.root, "tabindex");
  return given === undefined ? {} : { tabindex: given };
}

function suspendUntilLoaded(read: () => unknown): void {
  untrack(read);
}

export function Toggle<T extends ValidComponent = "button">(props: ToggleProps<T>): JSX.Element;
export function Toggle(props: ToggleProps): JSX.Element;
export function Toggle(rawProps: ToggleProps) {
  const props = withDefaults(defaults, rawProps);
  const [active, setActive] = createShownValue({
    value: () => props.active,
    defaultValue: () => props.defaultActive,
    finalValue: false,
    onChange: (next) => ifLoaded(() => props.onActiveChange)?.(next),
  });
  suspendUntilLoaded(() => props.active);
  const behaviour = createBehaviour(
    toggle,
    () => ({
      pressed: active(),
      disabled: Boolean(props.disabled),
      onPressedChange: (pressed, sdk) => {
        if (sdk.reason !== "press") {
          setActive(pressed);
          flush();
          if (ifLoaded(active) === pressed) return;
        }
        sdk.cancel();
      },
    }),
    () => isNativeButton(props),
  );
  const onClick = (event: MouseEvent) => {
    const state = ifLoaded(() => ({ active: active(), disabled: props.disabled }));
    if (state === undefined || state.disabled) {
      event.preventDefault();
      return;
    }
    setActive(!state.active);
    callHandler(
      ifLoaded(() => props.onClick),
      event,
    );
  };
  const { root } = behaviour.bind(
    createParts(toggleVariables, styles, props, {
      owns: (key) => stateKeys.has(key),
      keep: [
        "active",
        "defaultActive",
        "onActiveChange",
        "disabled",
        "size",
        "autoWidth",
        "children",
      ],
      variables: {
        "toggle-radius": "radius",
        "toggle-size": "size",
      },
      mod: () => [
        sizeMod(props.size),
        {
          active: Boolean(active()),
          "auto-width": Boolean(props.autoWidth),
          disabled: Boolean(props.disabled),
        },
      ],
      isPressable: () => !props.disabled,
      color: { variants: variantsOfToggle, default: unlistedVariant } satisfies ColorOption,
    }),
    {
      root: {
        slot: "root",
        own: {
          onClick,
          onAuxClick: opensNoLinkWhile(() => ifLoaded(() => Boolean(props.disabled)) ?? true),
        },
        ours: [
          "aria-disabled",
          "data-disabled",
          "data-pressed",
          "data-slot",
          "disabled",
          "tabindex",
          "type",
        ],
      },
    },
  );
  const Root = dynamic(() => props.renderRoot ?? props.component);
  return (
    <Root
      {...root}
      {...buttonAttributes(props, buttonType(props), {
        disabled: props.disabled && isNativeButton(props),
        ariaDisabled: props.disabled,
      })}
      {...tabIndexOf(props)}
      aria-pressed={active() ? "true" : "false"}
    >
      {props.children}
    </Root>
  );
}

Toggle.classes = { root: stableClass("Toggle", "root") };
Toggle.extend = extend<ToggleProps>;
const generic: <T extends ValidComponent = "button">(props: ToggleProps<T>) => JSX.Element = Toggle;
Toggle.withProps = withProps(generic);
