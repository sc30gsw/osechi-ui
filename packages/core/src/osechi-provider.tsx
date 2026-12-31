import type { JSX } from "@solidjs/web";
import { createMediaQuery } from "@osechi/primitives";
import { createMemo, Show, untrack, useContext } from "solid-js";
import {
  ColorSchemeContext,
  createProvidedColorScheme,
  type ProvidedColorScheme,
} from "#/src/color-scheme.ts";
import { nestedScheme } from "#/src/color-scheme-states.ts";
import type { OsechiColorSchemeManager } from "#/src/color-scheme-manager.ts";
import {
  type ColorSchemeOptions,
  defaultColorScheme,
  prefersColorScheme,
} from "#/src/color-schemes.ts";
import {
  type OsechiCssVariablesResolver,
  resolvedDeclarationsOf,
} from "#/src/css-variables-resolver.ts";
import { type OsechiTheme, themeStyleSheet } from "#/src/create-theme.ts";
import { mergeTheme } from "#/src/merge-themes.ts";
import { EnvContext, type OsechiEnv, createEnv } from "#/src/env.ts";
import { LibraryStyle } from "#/src/library-style.tsx";
import { localStorageColorSchemeManager } from "#/src/local-storage-manager.ts";
import { LookOutsideContext } from "#/src/headless-look.ts";
import { type GetStyleNonce, nonceOf, PageNonceContext } from "#/src/run-time-style.ts";
import { type DefaultValues, defaultsOf, type WithDefaults, withDefaults } from "#/src/parts.ts";
import { StaticClassesContext, useStaticClasses } from "#/src/static-classes.ts";
import { transitionStopRules } from "#/src/style-prop-table.ts";
import { breakpointStyleSheet } from "#/src/breakpoint-style-sheet.ts";
import { breakpointsOf } from "#/src/theme-breakpoints.ts";
import { noTheme, ThemeContext, useTheme } from "#/src/theme-context.ts";

/** @public */
export type OsechiProviderProps = ColorSchemeOptions & {
  /** The components below it take their `components` entry from it, and the function forms of `classes`, `styles`, `vars` and `style` below it receive it. A provider inside another gives them the outer provider's theme with its own keys over it: where both hold a record the two merge one level down, so an inner `components` entry for a component replaces the outer one, and an entry given `undefined` or `null`, at either level, leaves the outer value, but for a `null` in `other`, which stays. A new theme keeps the children of every component, including when the entry adds or removes a `defaultProps` key. With no provider they receive an empty theme. */
  theme?: OsechiTheme;
  /** Given `false`, a provider inside another starts its theme from the defaults, not from the outer provider's theme, so no key, component entry or palette of the outer theme reaches the components below it. Under a `cssVariablesSelector` of its own, one that no other provider uses, it also writes the library's default tokens, so the outer theme's values for them do not reach what it selects, while the custom properties of a palette the outer theme adds, and those the outer `cssVariablesResolver` adds, still do. Under `:root`, the default, and `:host` it does not write them, so the outer theme's values stay. The colour scheme, the nonce, `env`, `classNamesPrefix` and `withStaticClasses` still pass on. */
  inherit?: boolean;
  /** The nonce goes on every style the library adds at run time; without it, or when it gives `undefined`, `null` or an empty or blank string, a provider inside another uses the outer provider's nonce. */
  getStyleNonce?: GetStyleNonce;
  /** The theme's custom properties go on what it selects, not on the children alone. Its colours and shadows, which can differ by scheme, also go on every colour-scheme element below it. */
  cssVariablesSelector?: string;
  withCssVariables?: boolean;
  /** Adds custom properties to the ones the theme writes, `variables` in both schemes and `light` and `dark` over them where the nearest colour scheme is that one, on `cssVariablesSelector` and on every colour-scheme element below it. It receives this provider's theme merged over the providers around it, and a provider inside another does not pass it on. Nothing is written with `withCssVariables={false}`, and an entry whose name does not start with `--` or whose value cannot be written is left out. */
  cssVariablesResolver?: OsechiCssVariablesResolver;
  /** Uses `localStorage` unless given. */
  colorSchemeManager?: OsechiColorSchemeManager;
  /** `test` turns off what the browser would take time over: a `Transition` shows or hides its child at once, an `OptionalPortal` renders in place, and a `Collapse`, an `Accordion` and a `Modal` open and close with no transition. A provider inside another that is not given it passes on the outer provider's. */
  env?: OsechiEnv;
  /** The one word, with no space in it, that the class that names each part starts with, `osechi` unless given: with `app`, the root of a Button carries `app-Button-root`, not `osechi-Button-root`. The part then also carries `osechi-part`, which the library's stylesheet knows its parts by. `Button.classes` keeps the default names. A provider inside another that is not given it passes on the outer provider's. */
  classNamesPrefix?: string;
  /** Given `false`, no part carries the class that names it, as `osechi-Button-root`, and each carries `osechi-part` instead, which the library's stylesheet knows its parts by. The classes of the library's look, and the ones a component or the theme is given, stay. A provider inside another that is not given it passes on the outer provider's. */
  withStaticClasses?: boolean;
  /** `<html>` unless given. A provider inside another that is not given it passes on the outer provider's scheme, and throws if it is given `colorSchemeManager`, `defaultColorScheme` or `forceColorScheme`. */
  getRootElement?: () => HTMLElement | undefined;
  children?: JSX.Element;
};

const defaults = defaultsOf<OsechiProviderProps>()({
  defaultColorScheme,
  cssVariablesSelector: ":root",
  inherit: true,
  withCssVariables: true,
});
const transitionStopRule = "*,*::before,*::after{transition:none!important}";
const schemeProps = [
  "colorSchemeManager",
  "defaultColorScheme",
  "forceColorScheme",
] as const satisfies readonly (keyof OsechiProviderProps)[];

function colorSchemeOf(
  given: OsechiProviderProps,
  props: WithDefaults<OsechiProviderProps, DefaultValues<typeof defaults>>,
  outer: ProvidedColorScheme | null,
): ProvidedColorScheme {
  const passedOn = untrack(() => ({
    root: given.getRootElement !== undefined,
    scheme: schemeProps.filter((name) => given[name] !== undefined),
  }));
  const decision = nestedScheme(outer !== null, passedOn.root, passedOn.scheme.length > 0);
  switch (decision) {
    case "throw":
      throw new Error(
        `An OsechiProvider inside another is given ${passedOn.scheme.join(", ")} and no getRootElement. Give it getRootElement, the element its own scheme is written on, or leave these props out, and it passes on the scheme of the provider around it.`,
      );
    case "own":
      return createProvidedColorScheme({
        manager: () => props.colorSchemeManager ?? localStorageColorSchemeManager(),
        defaultColorScheme: () => props.defaultColorScheme,
        forceColorScheme: () => props.forceColorScheme,
        getRootElement: () =>
          props.getRootElement === undefined ? document.documentElement : props.getRootElement(),
      });
    case "pass":
      if (outer === null) {
        throw new Error(
          "An OsechiProvider was told to pass on the scheme of a provider around it, and there is none.",
        );
      }
      return outer;
    default: {
      const exhaustive: never = decision;
      throw new Error(exhaustive);
    }
  }
}

/** @public */
export function OsechiProvider(rawProps: OsechiProviderProps) {
  const props = withDefaults(defaults, rawProps);
  const outerNonce = useContext(PageNonceContext);
  const surroundingScheme = useContext(ColorSchemeContext);
  const lookOutside = useContext(LookOutsideContext);
  const outerScheme = lookOutside === null ? surroundingScheme : lookOutside.scheme;
  const colorScheme = colorSchemeOf(rawProps, props, outerScheme);
  const outerTheme = useTheme();
  const writtenTheme = lookOutside?.writtenTheme ?? outerTheme;
  const outerEnv = createEnv();
  const outerStaticClasses = useStaticClasses();
  const ownsScheme = outerScheme !== colorScheme;
  const mergedTheme = createMemo(() =>
    mergeTheme(props.inherit ? outerTheme() : noTheme, props.theme),
  );
  const staticClasses = () => ({
    prefix: props.classNamesPrefix ?? outerStaticClasses().prefix,
    shown: props.withStaticClasses ?? outerStaticClasses().shown,
  });
  const unwrittenThemes = () => (props.inherit ? (lookOutside?.unwrittenThemes ?? []) : []);
  const styleSheetOfUnwritten = () =>
    unwrittenThemes()
      .map((theme) =>
        themeStyleSheet(theme() ?? {}, {
          selector: props.cssVariablesSelector,
          merged: mergedTheme(),
        }),
      )
      .join("");
  const styleSheetOfOwn = () =>
    themeStyleSheet(props.theme ?? {}, {
      selector: props.cssVariablesSelector,
      merged: mergedTheme(),
      resolved: resolvedDeclarationsOf(props.cssVariablesResolver?.(mergedTheme())),
      resetsOuterTheme: outerScheme !== null && !props.inherit,
    }) ?? "";
  const styleSheet = () =>
    props.withCssVariables ? `${styleSheetOfUnwritten()}${styleSheetOfOwn()}` : "";
  const ownBreakpoints = createMemo(() => {
    const own = breakpointsOf(mergedTheme());
    return own.id === undefined || own.id === breakpointsOf(writtenTheme()).id
      ? undefined
      : breakpointStyleSheet(own);
  });
  return (
    <LookOutsideContext value={null}>
      <PageNonceContext value={() => nonceOf(props.getStyleNonce?.()) ?? outerNonce()}>
        <ColorSchemeContext value={colorScheme}>
          <EnvContext value={() => props.env ?? outerEnv()}>
            <StaticClassesContext value={staticClasses}>
              <ThemeContext value={mergedTheme}>
                <Show when={styleSheet()}>{(css) => <LibraryStyle of="theme" css={css()} />}</Show>
                <Show when={ownBreakpoints()}>
                  {(css) => <LibraryStyle of="breakpoints" css={css()} />}
                </Show>
                <Show when={ownsScheme && colorScheme.transitionsStopped()}>
                  <LibraryStyle of={transitionStopRules} css={transitionStopRule} />
                </Show>
                {props.children}
              </ThemeContext>
            </StaticClassesContext>
          </EnvContext>
        </ColorSchemeContext>
      </PageNonceContext>
    </LookOutsideContext>
  );
}

const nothingToUndo = () => () => {};

function createSchemeOfTheSystem(): ProvidedColorScheme {
  const prefersDark = createMediaQuery(prefersColorScheme("dark"));
  return {
    colorScheme: () => "auto",
    computedColorScheme: () => (prefersDark() ? "dark" : "light"),
    acceptsChange: () => false,
    transitionsStopped: () => false,
    holdTransitions: nothingToUndo,
    onSchemeWritten: nothingToUndo,
    setColorScheme: () => {},
    toggleColorScheme: () => {},
    clearColorScheme: () => {},
  };
}

/** @public */
export type HeadlessOsechiProviderProps = Pick<OsechiProviderProps, "theme" | "env" | "children">;

/**
 * Every component below it keeps its behaviour, its accessibility and its `data-` attributes, and has none of the library's look: no class of the library's, the ones that name each part included, no custom property a prop such as `size`, `radius` or `color` sets, and no variable of the theme. An app that loads no stylesheet of the library gives the look through `classes`, `styles`, `vars` and the theme's `components`. A style prop writes its value for every width into the element's `style`, and none for a breakpoint. A name from the theme, such as `p="md"` or `c="red"`, writes a `--osechi-` variable that this provider gives no value, so write lengths and colours. `lightHidden`, `darkHidden`, `hiddenFrom` and `visibleFrom` do nothing. The text of `VisuallyHidden` stays out of sight, and so does what the parts write with it for a screen reader. A `Drawer` with `snapPoints` writes the place it rests at to `--drawer-rest`, so give its content a style such as `top: var(--drawer-rest)`. The colour scheme is the system's, and its controls change nothing. An `OsechiProvider` inside it brings the look back, with this provider's theme and the scheme of the `OsechiProvider` outside it, or a scheme of its own when there is none.
 *
 * @public
 */
export function HeadlessOsechiProvider(props: HeadlessOsechiProviderProps) {
  const outerTheme = useTheme();
  const outerEnv = createEnv();
  const surroundingScheme = useContext(ColorSchemeContext);
  const lookOutside = useContext(LookOutsideContext) ?? {
    scheme: surroundingScheme,
    writtenTheme: outerTheme,
    unwrittenThemes: [],
  };
  const unwrittenThemes = [...lookOutside.unwrittenThemes, () => props.theme];
  const mergedTheme = createMemo(() => mergeTheme(outerTheme(), props.theme));
  return (
    <LookOutsideContext value={{ ...lookOutside, unwrittenThemes }}>
      <ColorSchemeContext value={createSchemeOfTheSystem()}>
        <EnvContext value={() => props.env ?? outerEnv()}>
          <ThemeContext value={mergedTheme}>{props.children}</ThemeContext>
        </EnvContext>
      </ColorSchemeContext>
    </LookOutsideContext>
  );
}
