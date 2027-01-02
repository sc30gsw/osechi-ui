import * as stylex from "@stylexjs/stylex";
import { dynamic, type JSX, type ValidComponent } from "@solidjs/web";
import { createMemo, createSignal, onSettled, Show, useContext } from "solid-js";
import { paintedAvatar, variantsOfAvatar } from "#/src/avatar-colors.ts";
import { AvatarGroupContext } from "#/src/avatar-group-context.ts";
import { AvatarPlaceholder } from "#/src/avatar-placeholder.tsx";
import { avatarSizeLengths } from "#/src/avatar-size.ts";
import type { AvatarOwnProps } from "#/src/avatar-own-props.ts";
import { avatarVariables } from "#/src/Avatar.variables.ts";
import { AvatarGroup } from "#/src/AvatarGroup.tsx";
import { sizeMod } from "#/src/box-mod.ts";
import { callHandler } from "#/src/call-handler.ts";
import type { ColorOption } from "#/src/colors.ts";
import { focusRing } from "#/src/focus-ring.stylex.ts";
import { noRing, type RingStyles, themeRings } from "#/src/interaction-classes.ts";
import { isLinkOrButton } from "#/src/is-link-or-button.ts";
import {
  createParts,
  defaultsOf,
  extend,
  type PolymorphicProps,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { reloadIfFailedBeforeHydration } from "#/src/reload-if-failed-before-hydration.ts";
import { stableClass } from "#/src/stable-class.ts";
import { shrinks } from "#/src/statuses.stylex.ts";
import { tokens } from "#/src/tokens.stylex.ts";
import { variantBorder } from "#/src/variant-border.stylex.ts";
import { variantColors } from "#/src/variant-colors.stylex.ts";
import { rootVariablesOf, varsResolverOf } from "#/src/vars-resolver.ts";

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
    transform: { default: null, [`${canPress}:active`]: shrinks.to97 },
    "--osechic-press-x": "50%",
    "--osechic-press-y": "50%",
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
  AvatarOwnProps
>;

const defaults = defaultsOf<AvatarProps>(avatarVariables)({ component: "div" });

const rootVariables = rootVariablesOf(avatarVariables, defaults, {
  variables: {
    "avatar-placeholder-fz": ({ size }) => avatarSizeLengths(size).fontSize,
    "avatar-radius": "radius",
    "avatar-size": ({ size }) => avatarSizeLengths(size).size,
  },
  color: {
    variants: variantsOfAvatar,
    default: "light",
    paints: { "--avatar-bg": "background", "--avatar-color": "color", "--avatar-bd": "line" },
    painted: paintedAvatar,
  } satisfies ColorOption,
});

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
    ...rootVariables,
    isPressable: () => isLinkOrButton(props),
    ring: groupedRings,
    mod: () => [sizeMod(props.size), { withinGroup }],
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
          ref={(element) => (image = element)}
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
Avatar.varsResolver = varsResolverOf(avatarVariables, defaults, rootVariables);
Avatar.extend = extend<AvatarProps>;
const generic: <T extends ValidComponent = "div">(props: AvatarProps<T>) => JSX.Element = Avatar;
Avatar.withProps = withProps(generic);
