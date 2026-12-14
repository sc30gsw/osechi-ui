import type { JSX } from "@solidjs/web";
import { omit, Show } from "solid-js";
import { Portal, type PortalProps } from "#/src/portal.tsx";
import { defaultsOf, withDefaults } from "#/src/parts.ts";

export type OptionalPortalProps = PortalProps & {
  /** `false` renders the children in place, with no portal. */
  withinPortal?: boolean;
};

const defaults = defaultsOf<OptionalPortalProps>("OptionalPortal")({ withinPortal: true });

export function OptionalPortal(rawProps: OptionalPortalProps): JSX.Element {
  const props = withDefaults(defaults, rawProps);
  const portalProps = omit(props, "withinPortal");
  return (
    <Show when={props.withinPortal} fallback={props.children}>
      <Portal {...portalProps} />
    </Show>
  );
}
