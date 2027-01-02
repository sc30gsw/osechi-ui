import * as stylex from "@stylexjs/stylex";
import type { JSX, ValidComponent } from "@solidjs/web";
import { children, createUniqueId, Show } from "solid-js";
import { AccordionChevron } from "#/src/AccordionChevron.tsx";
import { createAskedValue } from "#/src/asked-value.ts";
import { sizeMod } from "#/src/box-mod.ts";
import { callHandler } from "#/src/call-handler.ts";
import { Collapse } from "#/src/Collapse.tsx";
import type { ColorOption, ColorProps } from "#/src/colors.ts";
import type { OsechiTheme } from "#/src/create-theme.ts";
import { declarable } from "#/src/css-syntax.ts";
import { defaultRadius } from "#/src/default-radius.stylex.ts";
import { giveRef } from "#/src/give-ref.ts";
import {
  childrenOffsets,
  isNamedNavLinkSize,
  type NamedNavLinkSize,
} from "#/src/nav-link-offsets.ts";
import { navLinkOutcome, type NavLinkPress } from "#/src/nav-link-states.ts";
import { navLinkVariables } from "#/src/NavLink.variables.ts";
import {
  createParts,
  defaultsOf,
  extend,
  givenUnder,
  type PolymorphicProps,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { rendersSomething } from "#/src/renders-something.ts";
import { createShownValue } from "#/src/shown-value.ts";
import { stableClass } from "#/src/stable-class.ts";
import { shrinks, statuses } from "#/src/statuses.stylex.ts";
import { cssValue, type Spacing, type VariableProp } from "#/src/style-props.ts";
import { textId } from "#/src/text-id.ts";
import { tokens } from "#/src/tokens.stylex.ts";
import { UnstyledButton } from "#/src/UnstyledButton.tsx";
import { variantColors } from "#/src/variant-colors.stylex.ts";
import { writingDirection } from "#/src/writing-direction.stylex.ts";
import { rootVariablesOf, varsResolverOf } from "#/src/vars-resolver.ts";

const active = ':is([data-active], [aria-current="page"])';
const inactive = ':not([data-active], [aria-current="page"])';
const enabled = ":not([data-disabled])";
const touch = "@media (pointer: coarse)";
const hover = ':hover:not(:active, [data-active], [aria-current="page"], [data-disabled])';
const rail = '[data-variant="rail"]';
const mouse = "@media (hover: hover)";
const forcedColors = "@media (forced-colors: active)";
const reducedMotion = "@media (prefers-reduced-motion: reduce)";
const rightToLeft = `:where(${writingDirection.rightToLeft})`;

const rowHeight = "calc(var(--nl-padding-y) * 2 + var(--nl-fz) * 12 / 7)";

const guidelineWidth = "0.0625rem";
const railWidth = "0.125rem";

const styles = stylex.create({
  root: {
    "--nl-bg": { default: variantColors.background, [forcedColors]: "Highlight" },
    "--nl-chevron-size": "calc(0.875rem + var(--osechic-size-step))",
    "--nl-color": { default: variantColors.color, [forcedColors]: "HighlightText" },
    "--nl-content-color-adjust": {
      default: "auto",
      [active]: "none",
    },
    "--nl-description-fz": {
      default: tokens["--osechi-font-size-xs"],
      '[data-size="xs"]': "0.6875rem",
      '[data-size="md"]': tokens["--osechi-font-size-sm"],
      '[data-size="lg"]': tokens["--osechi-font-size-md"],
      '[data-size="xl"]': tokens["--osechi-font-size-lg"],
    },
    "--nl-fz": {
      default: tokens["--osechi-font-size-sm"],
      '[data-size="xs"]': tokens["--osechi-font-size-xs"],
      '[data-size="md"]': tokens["--osechi-font-size-md"],
      '[data-size="lg"]': tokens["--osechi-font-size-lg"],
      '[data-size="xl"]': tokens["--osechi-font-size-xl"],
    },
    "--nl-hover": { default: variantColors.hover, [forcedColors]: "Highlight" },
    "--nl-padding-x": "calc(0.5rem + var(--osechic-size-step))",
    "--nl-padding-y": "calc(0.375rem + var(--osechic-size-step))",
    "--nl-left-section-color": {
      default: "currentColor",
      [`${rail}${active}`]: "var(--nl-rail-icon-color)",
    },
    "--nl-rail-color": {
      default: "var(--osechic-shade-filled)",
      [forcedColors]: "HighlightText",
    },
    "--nl-rail-icon-color": {
      default: "var(--osechic-shade-9)",
      [forcedColors]: "HighlightText",
    },
    "--nl-section-gap": "calc(0.75rem + var(--osechic-size-step))",
    "--osechic-size-step": {
      default: "0rem",
      '[data-size="xs"]': "-0.125rem",
      '[data-size="md"]': "0.125rem",
      '[data-size="lg"]': "0.25rem",
      '[data-size="xl"]': "0.375rem",
    },
    WebkitUserSelect: "none",
    alignItems: "center",
    backgroundColor: {
      default: "transparent",
      [hover]: { default: null, [mouse]: tokens["--osechi-color-default"] },
      [active]: "var(--nl-bg)",
      [`${active}:hover${enabled}`]: { default: null, [mouse]: "var(--nl-hover)" },
      [`:active${enabled}${inactive}`]: tokens["--osechi-color-default-hover"],
      [`${active}:active${enabled}`]: "var(--nl-hover)",
    },
    borderRadius: `var(--nl-radius, var(${defaultRadius.property}, ${tokens["--osechi-radius-2xl"]}))`,
    borderEndStartRadius: { default: null, [rail]: 0 },
    borderStartStartRadius: { default: null, [rail]: 0 },
    color: {
      default: "inherit",
      [inactive]: tokens["--osechi-color-text"],
      [active]: "var(--nl-color)",
      [`${active}:hover${enabled}`]: { default: null, [mouse]: "var(--nl-color)" },
      [`${active}:active${enabled}`]: "var(--nl-color)",
    },
    cursor: {
      default: null,
      "[data-disabled]": "not-allowed",
    },
    display: "flex",
    fontFamily: tokens["--osechi-font-family"],
    fontSize: { default: null, "[data-variant]": "var(--nl-fz)" },
    gap: "var(--nl-section-gap)",
    lineHeight: "calc(10 / 7)",
    minHeight: {
      default: rowHeight,
      [touch]: `max(${rowHeight}, 2.75rem)`,
    },
    opacity: {
      default: null,
      "[data-disabled]": statuses.disabledOpacity,
    },
    paddingBlock: "var(--nl-padding-y)",
    paddingInline: "var(--nl-padding-x)",
    position: "relative",
    transform: {
      default: null,
      [`:active${enabled}`]: shrinks.to98,
    },
    "--osechic-press-x": "50%",
    "--osechic-press-y": "50%",
    transitionDuration: `${tokens["--osechi-duration-normal"]}, ${tokens["--osechi-duration-fast"]}`,
    transitionProperty: {
      default: "transform, background-color",
      [reducedMotion]: "none",
    },
    transitionTimingFunction: `${tokens["--osechi-ease-smooth"]}, ${tokens["--osechi-ease-out"]}`,
    userSelect: "none",
    width: "100%",
    "::before": {
      backgroundColor: "var(--nl-rail-color)",
      content: { default: null, [`${rail}${active}`]: '""' },
      insetBlock: 0,
      insetInlineStart: 0,
      pointerEvents: "none",
      position: "absolute",
      width: railWidth,
    },
  },
  section: {
    alignItems: "center",
    color: {
      default: "inherit",
      '[data-position="left"]': "var(--nl-left-section-color)",
    },
    display: "flex",
    flexShrink: 0,
    forcedColorAdjust: "var(--nl-content-color-adjust)",
    justifyContent: "center",
    transform: {
      default: null,
      "[data-rotate]": { default: "rotate(90deg)", [rightToLeft]: "rotate(-90deg)" },
    },
    transitionDuration: tokens["--osechi-duration-normal"],
    transitionProperty: {
      default: "transform",
      [reducedMotion]: "none",
    },
    transitionTimingFunction: tokens["--osechi-ease-out"],
  },
  body: {
    flexBasis: "0%",
    flexGrow: 1,
    forcedColorAdjust: "var(--nl-content-color-adjust)",
    overflow: "hidden",
    overflowWrap: "break-word",
    textOverflow: "ellipsis",
    whiteSpace: {
      default: null,
      "[data-no-wrap]": "nowrap",
    },
  },
  label: { fontWeight: tokens["--osechi-font-weight-medium"] },
  description: {
    display: "block",
    fontSize: "var(--nl-description-fz)",
    lineHeight: "calc(4 / 3)",
    overflow: "hidden",
    textOverflow: "ellipsis",
  },
  chevron: {
    "--accordion-chevron-icon-size": "var(--nl-chevron-size)",
    transform: {
      default: "rotate(-90deg)",
      [rightToLeft]: "rotate(90deg)",
    },
  },
  collapse: {},
  children: {
    "--nl-guideline-offset": {
      default: "calc(var(--nl-offset) - 0.1875rem)",
      [rail]: "var(--nl-offset)",
    },
    paddingInlineStart: "var(--nl-offset)",
    position: "relative",
    "::before": {
      backgroundColor: {
        default: tokens["--osechi-color-separator"],
        [forcedColors]: "CanvasText",
      },
      content: { default: null, "[data-with-guideline]": '""' },
      insetBlock: 0,
      insetInlineStart: "var(--nl-guideline-offset)",
      pointerEvents: "none",
      position: "absolute",
      width: guidelineWidth,
    },
  },
});

const variantsOfNavLink = ["filled", "light", "subtle", "rail"] as const;

export type NavLinkProps<T extends ValidComponent = "a"> = PolymorphicProps<
  T,
  typeof styles,
  ColorProps<(typeof variantsOfNavLink)[number]> & {
    label?: JSX.Element;
    /** Shown under the label. */
    description?: JSX.Element;
    leftSection?: JSX.Element;
    /** Takes the place of the chevron that a link with nested links shows. `null` leaves it out. */
    rightSection?: JSX.Element;
    /** Shows the link in its active look, as `aria-current="page"` does. */
    active?: boolean;
    /** `sm` unless given: the size of the text, the space around it, the chevron and the indent of the nested links. A length is taken for each of them. */
    size?: NamedNavLinkSize | number | (string & {});
    /** The theme's `defaultRadius` unless given, or `--osechi-radius-2xl` when the theme has none. The `rail` variant rounds the end side only. */
    radius?: VariableProp<typeof navLinkVariables, "nl-radius">;
    /** Cuts a long label and description with an ellipsis; they wrap otherwise. */
    noWrap?: boolean;
    /** Nested links. With any, a press opens or closes them, an `href` is not followed, and the link is a `button` unless it has an `href` or a `component`. */
    children?: JSX.Element;
    /** Whether the nested links are open. Giving it makes the component controlled: they open and close only when it changes. */
    opened?: boolean;
    /** Whether the nested links are open at first while `opened` is not given. */
    defaultOpened?: boolean;
    /** Called with the state that a press asks for. */
    onChange?: (opened: boolean) => void;
    /** Keeps the right section still while the nested links are open. */
    disableRightSectionRotation?: boolean;
    /** The indent of the nested links, a key of the `spacing` scale or a length. Unless given, it follows `size`: at a named size, their labels line up with this one's when `leftSection` is an icon of that size, 1rem at `sm` times the theme's `scale`. */
    childrenOffset?: Spacing;
    /** Draws a line along the start of the nested links. */
    withGuideline?: boolean;
    /** The link ignores clicks but stays focusable, with `aria-disabled`. */
    disabled?: boolean;
    /** Keeps closed nested links in the document. With `false` they are created as they open and taken out once they have closed, and until they open any `children` given count as nested links, even ones that render nothing. */
    keepMounted?: boolean;
  }
>;

const defaultVariant = "light";
const defaults = defaultsOf<NavLinkProps>(navLinkVariables)({
  variant: defaultVariant,
  keepMounted: true,
});

function lengthOf(size: NavLinkProps["size"]): string | number | undefined {
  return isNamedNavLinkSize(size) ? undefined : size;
}

function offsetOf(
  { childrenOffset, size }: Pick<NavLinkProps, "childrenOffset" | "size">,
  theme: OsechiTheme,
): string {
  const given = declarable(childrenOffset);
  if (given !== undefined) return cssValue({ kind: "length", scale: "spacing" }, given, theme);
  const length = isNamedNavLinkSize(size) ? childrenOffsets[size] : declarable(size);
  return cssValue({ kind: "length" }, length ?? childrenOffsets.sm);
}

const rootVariables = rootVariablesOf(navLinkVariables, defaults, {
  variables: {
    "nl-chevron-size": (props) => lengthOf(props.size),
    "nl-description-fz": (props) => lengthOf(props.size),
    "nl-fz": (props) => lengthOf(props.size),
    "nl-padding-x": (props) => lengthOf(props.size),
    "nl-padding-y": (props) => lengthOf(props.size),
    "nl-radius": "radius",
    "nl-section-gap": (props) => lengthOf(props.size),
  },
  color: {
    variants: variantsOfNavLink,
    default: defaultVariant,
    paints: {
      "--nl-bg": "background",
      "--nl-hover": "hover",
      "--nl-color": "color",
      "--nl-rail-color": "solid",
      "--nl-rail-icon-color": "deep",
    },
  } satisfies ColorOption,
});

export function NavLink<T extends ValidComponent = "a">(props: NavLinkProps<T>): JSX.Element;
export function NavLink(props: NavLinkProps): JSX.Element;
export function NavLink(rawProps: NavLinkProps) {
  const props = withDefaults(defaults, rawProps);
  const label = children(() => props.label);
  const description = children(() => props.description);
  const left = children(() => props.leftSection);
  const right = children(() => props.rightSection);
  const nested = children(() => props.children);
  const createsNested = () => props.keepMounted || opened();
  const givesNested = () => "children" in props;
  const hasNested = () => (createsNested() ? rendersSomething(nested()) : givesNested());
  const isToggle = () => (props.keepMounted ? hasNested() : givesNested()) && !props.href;
  const hasRight = () => rendersSomething(right());
  const hasChevron = () => {
    const given = right();
    return given === undefined && hasNested();
  };
  const [opened, setOpened] = createShownValue<boolean>({
    value: () => props.opened,
    defaultValue: () => props.defaultOpened,
    finalValue: false,
    onChange: (next) => props.onChange?.(next),
  });
  const asked = createAskedValue(opened, setOpened);
  const generatedId = createUniqueId();
  const leftToAttributes = (name: string) => givenUnder(props.attributes?.root, name) !== undefined;
  const { root, part } = createParts(navLinkVariables, styles, props, {
    drawnByComponents: ["chevron", "collapse"],
    keep: [
      "active",
      "children",
      "childrenOffset",
      "defaultOpened",
      "description",
      "disabled",
      "disableRightSectionRotation",
      "keepMounted",
      "label",
      "leftSection",
      "noWrap",
      "onChange",
      "onClick",
      "onKeyDown",
      "opened",
      "rightSection",
      "size",
      "withGuideline",
    ],
    ...rootVariables,
    isPressable: () => !props.disabled,
    own: {
      get "aria-controls"() {
        return leftToAttributes("aria-controls") || !hasNested() ? undefined : collapseId();
      },
      get "aria-disabled"() {
        return leftToAttributes("aria-disabled") || !props.disabled ? undefined : "true";
      },
      get "aria-expanded"() {
        if (leftToAttributes("aria-expanded") || !hasNested()) return undefined;
        return opened() ? "true" : "false";
      },
    },
    mod: () => [
      sizeMod(props.size),
      { disabled: props.disabled, active: props.active, expanded: opened() },
    ],
    attributesOf: {
      body: () => ({ "data-no-wrap": props.noWrap }),
      description: () => ({ "data-active": props.active }),
      children: () => ({
        "data-variant": props.variant,
        "data-with-guideline": props.withGuideline,
      }),
    },
    wraps: [],
  });
  const collapseId = () => textId(givenUnder(props.attributes?.collapse, "id")) ?? generatedId;
  const press = (
    kind: NavLinkPress,
    event: MouseEvent | KeyboardEvent,
    handler: NavLinkProps["onClick"] | NavLinkProps["onKeyDown"],
    repeated: boolean,
  ) => {
    const next = !asked.now();
    const outcome = () =>
      navLinkOutcome(kind, {
        nested: hasNested(),
        button: event.currentTarget instanceof HTMLButtonElement,
        disabled: props.disabled === true,
        prevented: event.defaultPrevented,
        repeated,
      });
    if (outcome().hears) callHandler(handler, event);
    const { prevents, toggles } = outcome();
    if (prevents) event.preventDefault();
    if (toggles) asked.ask(next);
  };
  const refuseWhileDisabled = (event: Event) => {
    if (!props.disabled) return;
    event.preventDefault();
    event.stopPropagation();
  };
  const ref = (element: HTMLElement) => {
    element.addEventListener("click", refuseWhileDisabled);
    element.addEventListener("auxclick", refuseWhileDisabled);
    giveRef(root.ref, element);
  };
  const handleClick = (event: MouseEvent) => {
    refuseWhileDisabled(event);
    press("click", event, props.onClick, false);
  };
  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.code === "Space") press("space", event, props.onKeyDown, event.repeat);
    else callHandler(props.onKeyDown, event);
  };
  return (
    <>
      <UnstyledButton
        {...root}
        ref={ref}
        component={props.component ?? (isToggle() ? "button" : "a")}
        onClick={handleClick}
        onKeyDown={handleKeyDown}
        renderRoot={props.renderRoot}
        unstyled={props.unstyled}
      >
        <Show when={rendersSomething(left())}>
          <span {...part("section")} data-position="left">
            {left()}
          </span>
        </Show>
        <div {...part("body")}>
          <span {...part("label")}>{label()}</span>
          <span {...part("description")}>{description()}</span>
        </div>
        <Show when={hasChevron() || hasRight()}>
          <span
            {...part("section")}
            data-position="right"
            data-rotate={opened() && !props.disableRightSectionRotation ? "" : undefined}
          >
            <Show when={hasChevron()} fallback={right()}>
              <AccordionChevron {...part("chevron")} unstyled={props.unstyled} />
            </Show>
          </span>
        </Show>
      </UnstyledButton>
      <Show when={hasNested()}>
        <Collapse
          {...part("collapse")}
          id={collapseId()}
          expanded={opened()}
          keepMounted={props.keepMounted}
          vars={(theme) => ({ root: { "--nl-offset": offsetOf(props, theme) } })}
        >
          <div {...part("children")}>{nested()}</div>
        </Collapse>
      </Show>
    </>
  );
}

NavLink.classes = {
  root: stableClass("NavLink", "root"),
  section: stableClass("NavLink", "section"),
  body: stableClass("NavLink", "body"),
  label: stableClass("NavLink", "label"),
  description: stableClass("NavLink", "description"),
  chevron: stableClass("NavLink", "chevron"),
  collapse: stableClass("NavLink", "collapse"),
  children: stableClass("NavLink", "children"),
};
NavLink.varsResolver = varsResolverOf(navLinkVariables, defaults, rootVariables);
NavLink.extend = extend<NavLinkProps>;
const generic: <T extends ValidComponent = "a">(props: NavLinkProps<T>) => JSX.Element = NavLink;
NavLink.withProps = withProps(generic);
