import * as stylex from "@stylexjs/stylex";
import { type ComponentProps, dynamic, type JSX, type ValidComponent } from "@solidjs/web";
import { createMemo, createSignal, onSettled, Show, untrack, useContext } from "solid-js";
import { paintedAvatar, variantsOfAvatar } from "#/src/avatar-colors.ts";
import { AvatarGroupContext } from "#/src/avatar-group-context.ts";
import { AvatarPlaceholder } from "#/src/avatar-placeholder.tsx";
import { type AvatarSize, avatarSizeLengths } from "#/src/avatar-size.ts";
import { avatarVariables } from "#/src/Avatar.variables.ts";
import { AvatarGroup } from "#/src/AvatarGroup.tsx";
import { sizeMod } from "#/src/box-mod.ts";
import { disabledMark } from "#/src/button-behaviour.ts";
import { callHandler } from "#/src/call-handler.ts";
import type { Palette } from "#/src/color-table.ts";
import type { ColorOption, OsechiColor, OsechiGradient } from "#/src/colors.ts";
import { focusRing } from "#/src/focus-ring.stylex.ts";
import { noRing, type RingStyles, themeRings } from "#/src/interaction-classes.ts";
import {
  componentOf,
  createParts,
  defaultsOf,
  extend,
  givenUnder,
  type PolymorphicProps,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { reloadIfFailedBeforeHydration } from "#/src/reload-if-failed-before-hydration.ts";
import { stableClass } from "#/src/stable-class.ts";
import type { VariableProp } from "#/src/style-props.ts";
import { tokens } from "#/src/tokens.stylex.ts";
import { variantBorder } from "#/src/variant-border.stylex.ts";
import { variantColors } from "#/src/variant-colors.stylex.ts";

const nativeControl = ":is(:enabled, :disabled)";
const canPress =
  ':is(:any-link, :enabled:not(fieldset, input, textarea, select, option, optgroup)):not([data-disabled], [aria-disabled="true"])';

const styles = stylex.create({
  root: {
    "--avatar-bd": variantBorder.plain,
    "--avatar-bg": variantColors.background,
    "--avatar-color": variantColors.color,
    "--avatar-placeholder-fz": tokens["--osechi-font-size-sm"],
    "--avatar-radius": "9999px",
    "--avatar-size": "2.5rem",
    WebkitTapHighlightColor: "transparent",
    backgroundColor: {
      default: null,
      [nativeControl]: "transparent",
      "[data-within-group]": tokens["--osechi-color-body"],
    },
    borderRadius: "var(--avatar-radius)",
    borderStyle: { default: null, [nativeControl]: "none" },
    boxShadow: {
      default: null,
      "[data-within-group]": `0 0 0 0.125rem ${tokens["--osechi-color-body"]}`,
    },
    boxSizing: "border-box",
    cursor: { default: null, [canPress]: tokens["--osechi-cursor-type"] },
    display: "block",
    font: { default: null, [nativeControl]: "inherit" },
    height: "var(--avatar-size)",
    marginInlineStart: {
      default: null,
      "[data-within-group]": "var(--ag-offset)",
    },
    minWidth: "var(--avatar-size)",
    outlineColor: focusRing.color,
    outlineOffset: focusRing.outside,
    outlineStyle: {
      default: "none",
      ":focus-visible": "solid",
    },
    outlineWidth: focusRing.width,
    overflow: "hidden",
    padding: 0,
    position: "relative",
    textDecoration: "none",
    transform: { default: null, [`${canPress}:active`]: "scale(0.97)" },
    transitionDuration: tokens["--osechi-duration-fast"],
    transitionProperty: {
      default: "none",
      [canPress]: {
        default: "transform",
        "@media (prefers-reduced-motion: reduce)": "none",
      },
    },
    transitionTimingFunction: tokens["--osechi-ease-out"],
    userSelect: "none",
    width: "var(--avatar-size)",
    zIndex: { default: null, "[data-within-group]:focus-visible": 1 },
  },
  image: {
    backgroundColor: tokens["--osechi-color-default"],
    display: "block",
    height: "100%",
    objectFit: "cover",
    width: "100%",
  },
  placeholder: {
    alignItems: "center",
    backgroundColor: "var(--avatar-bg)",
    backgroundImage: variantColors.image,
    "border-block": "var(--avatar-bd)",
    "border-inline": "var(--avatar-bd)",
    borderRadius: "var(--avatar-radius)",
    boxSizing: "border-box",
    color: "var(--avatar-color)",
    display: "flex",
    fontFamily: tokens["--osechi-font-family"],
    fontSize: "var(--avatar-placeholder-fz)",
    fontWeight: tokens["--osechi-font-weight-medium"],
    height: "100%",
    justifyContent: "center",
    userSelect: "none",
    width: "100%",
  },
});

const overTheNext = stylex.create({
  focused: { zIndex: { default: null, "[data-within-group]:focus": 1 } },
});

const groupedRings: RingStyles = {
  always: { ...themeRings.always, ...overTheNext.focused },
  never: themeRings.never,
  ownClass: { ...noRing, ...overTheNext.focused },
};

export type AvatarProps<T extends ValidComponent = "div"> = PolymorphicProps<
  T,
  typeof styles,
  {
    /** A palette, a palette's shade or any CSS colour, or `initials` for a colour that `name` gives. */
    color?: Palette | "initials" | (string & {});
    variant?: (typeof variantsOfAvatar)[number];
    /** The theme's `autoContrast` unless given. On, the text on a solid colour is the one that meets its contrast. `false` makes it the theme's white. With neither `color` nor `variant` it changes nothing. */
    autoContrast?: boolean;
    /** The `gradient` variant's colours and angle. */
    gradient?: OsechiGradient;
    /** The width and the height: `xs` to `xl`, `md` when unset, a number of pixels or any CSS length. */
    size?: VariableProp<typeof avatarVariables, "avatar-size", AvatarSize>;
    /** Fully round when unset, also under a theme's `defaultRadius`. */
    radius?: VariableProp<typeof avatarVariables, "avatar-radius">;
    /** The address of the picture. Without one, and once it fails to load, the placeholder shows. */
    src?: string | null;
    /** The `alt` of the picture, and the `title` of the placeholder. Unset, the `title` is `name`, and the picture takes the `alt` of `imageProps`. With neither, assistive technology skips the picture. */
    alt?: string;
    /** The props of the picture's `img`. Its `src` is ignored, and an `alt` of the Avatar wins over its own. */
    imageProps?: ComponentProps<"img">;
    /** Whose picture it is. The placeholder shows the initials, and with `color="initials"` its colour comes from the name too. */
    name?: string;
    /** The colours `color="initials"` picks from: each of the library's palettes but `dark`, `gray`, `monochrome` and `yellow` when unset. */
    allowedInitialsColors?: readonly OsechiColor[];
    /** What the placeholder shows in place of the initials of `name`. With neither, it shows an icon of a person. */
    children?: JSX.Element;
  }
>;

const defaults = defaultsOf<AvatarProps>(avatarVariables)({ component: "div" });

function isPressable(props: AvatarProps): boolean {
  const given = (key: string) => givenUnder(props, key) ?? givenUnder(props.attributes?.root, key);
  if (disabledMark(props) || String(given("aria-disabled")) === "true") return false;
  const component = componentOf(props);
  if (component === "a") return given("href") !== undefined;
  return typeof component !== "string" || component === "button";
}

export function Avatar<T extends ValidComponent = "div">(props: AvatarProps<T>): JSX.Element;
export function Avatar(props: AvatarProps): JSX.Element;
export function Avatar(rawProps: AvatarProps) {
  const props = withDefaults(defaults, rawProps);
  const withinGroup = useContext(AvatarGroupContext);
  const src = createMemo(() => props.src);
  const [failed, setFailed] = createSignal(() => !src());
  const { root, part } = createParts(avatarVariables, styles, props, {
    keep: [
      "allowedInitialsColors",
      "alt",
      "autoContrast",
      "children",
      "color",
      "gradient",
      "imageProps",
      "name",
      "radius",
      "size",
      "src",
      "variant",
    ],
    variables: {
      "avatar-placeholder-fz": () => avatarSizeLengths(props.size).fontSize,
      "avatar-radius": "radius",
      "avatar-size": () => avatarSizeLengths(props.size).size,
    },
    isPressable: () => isPressable(props),
    ring: groupedRings,
    mod: () => [sizeMod(props.size), { withinGroup }],
    color: {
      variants: variantsOfAvatar,
      default: "light",
      painted: () => paintedAvatar(props),
    } satisfies ColorOption,
  });
  const picture = part("image", () => ({
    ...props.imageProps,
    alt: props.alt ?? props.imageProps?.alt ?? "",
  }));
  let image: HTMLImageElement | undefined;
  onSettled(() => reloadIfFailedBeforeHydration(image));
  const Root = dynamic(() => props.renderRoot ?? props.component);
  return (
    <Root {...root}>
      <Show
        when={!failed()}
        fallback={
          <span {...part("placeholder", () => ({ title: props.alt ?? props.name }))}>
            <AvatarPlaceholder name={props.name}>{props.children}</AvatarPlaceholder>
          </span>
        }
      >
        <img
          {...picture}
          ref={[
            (element: HTMLImageElement) => (image = element),
            untrack(() => props.imageProps?.ref) ?? [],
          ]}
          src={src() ?? undefined}
          onError={(event: Event) => {
            const isOfAReplacedPicture = event.currentTarget !== image;
            if (isOfAReplacedPicture) return;
            setFailed(true);
            callHandler(props.imageProps?.onError, event);
          }}
        />
      </Show>
    </Root>
  );
}

Avatar.Group = AvatarGroup;

Avatar.classes = {
  root: stableClass("Avatar", "root"),
  image: stableClass("Avatar", "image"),
  placeholder: stableClass("Avatar", "placeholder"),
};
Avatar.extend = extend<AvatarProps>;
const generic: <T extends ValidComponent = "div">(props: AvatarProps<T>) => JSX.Element = Avatar;
Avatar.withProps = withProps(generic);
