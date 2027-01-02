import * as stylex from "@stylexjs/stylex";
import { dynamic, type JSX, type ValidComponent } from "@solidjs/web";
import { useAppShell } from "#/src/app-shell-context.ts";
import {
  createParts,
  defaultsOf,
  extend,
  type PolymorphicProps,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { stableClass } from "#/src/stable-class.ts";

const styles = stylex.create({
  root: {
    boxSizing: "border-box",
    flexGrow: { default: 0, "[data-grow]": 1 },
    minHeight: { default: null, "[data-grow]": 0 },
  },
});

export type AppShellSectionProps<T extends ValidComponent = "div"> = PolymorphicProps<
  T,
  typeof styles,
  {
    /** Takes the height that the other sections leave. */
    grow?: boolean;
  }
>;

const defaults = defaultsOf<AppShellSectionProps>("AppShellSection")({ component: "div" });

export function AppShellSection<T extends ValidComponent = "div">(
  props: AppShellSectionProps<T>,
): JSX.Element;
export function AppShellSection(props: AppShellSectionProps): JSX.Element;
export function AppShellSection<T extends ValidComponent = "div">(
  rawProps: AppShellSectionProps<T>,
) {
  const props = withDefaults(defaults, rawProps);
  const shell = useAppShell("AppShell.Section");
  const { root } = createParts("AppShellSection", styles, props, {
    keep: ["grow"],
    mod: () => ({ grow: props.grow }),
    carried: shell.carried({ root: "section" }),
  });
  const Root = dynamic(() => props.renderRoot ?? props.component);
  return <Root {...root} />;
}

AppShellSection.classes = { root: stableClass("AppShellSection", "root") };
AppShellSection.extend = extend<AppShellSectionProps>;
const generic: <T extends ValidComponent = "div">(props: AppShellSectionProps<T>) => JSX.Element =
  AppShellSection;
AppShellSection.withProps = withProps(generic);
