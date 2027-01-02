import type { JSX } from "@solidjs/web";
import { children, Show } from "solid-js";
import type { ActionBarProps } from "#/src/ActionBar.tsx";
import { Affix, type AffixProps } from "#/src/Affix.tsx";
import { rendersSomething } from "#/src/renders-something.ts";
import { useTheme } from "#/src/theme-context.ts";
import { themeEntryOf } from "#/src/theme-entry.ts";
import { VisuallyHidden } from "#/src/VisuallyHidden.tsx";

const bottomEdge = { bottom: 30, left: 0, right: 0 } as const satisfies AffixProps["position"];

export function ActionBarPlace(props: {
  readonly bar: ActionBarProps;
  readonly isShown: boolean;
  readonly children: JSX.Element;
}): JSX.Element {
  const theme = useTheme();
  const ofTheTheme = () => themeEntryOf(theme(), "Affix").defaultProps["withSafeArea"];
  const announcement = children(() => props.bar.announcement);
  return (
    <Affix
      {...props.bar.affixProps}
      portalProps={props.bar.portalProps}
      position={props.bar.position ?? bottomEdge}
      style={[{ "pointer-events": "none" }, props.bar.affixProps?.style]}
      unstyled={props.bar.unstyled}
      withSafeArea={(props.bar.affixProps?.withSafeArea ?? ofTheTheme()) !== false}
      withinPortal={props.bar.withinPortal}
      zIndex={props.bar.zIndex}
    >
      <Show when={rendersSomething(announcement())}>
        <VisuallyHidden role="status" aria-live="polite">
          {props.bar.opened ? announcement() : undefined}
        </VisuallyHidden>
      </Show>
      <Show when={props.isShown}>{props.children}</Show>
    </Affix>
  );
}
