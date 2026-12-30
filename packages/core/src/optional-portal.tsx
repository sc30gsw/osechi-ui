import type { JSX } from "@solidjs/web";
import { omit, Show } from "solid-js";
import { createEnv } from "#/src/env.ts";
import { Portal, type PortalProps } from "#/src/portal.tsx";
import { defaultsWithoutLook, extend, withDefaults, withProps } from "#/src/parts.ts";

/** @public */
export type OptionalPortalProps = PortalProps & {
  /** `false` renders the children in place, with no portal. */
  withinPortal?: boolean;
};

const defaults = defaultsWithoutLook<OptionalPortalProps>("OptionalPortal")({ withinPortal: true });

/** @public */
export function OptionalPortal(rawProps: OptionalPortalProps): JSX.Element {
  const props = withDefaults(defaults, rawProps);
  const portalProps = omit(props, "withinPortal");
  const env = createEnv();
  return (
    <Show when={props.withinPortal && env() !== "test"} fallback={props.children}>
      <Portal {...portalProps} />
    </Show>
  );
}

OptionalPortal.extend = extend<OptionalPortalProps>;
OptionalPortal.withProps = withProps(OptionalPortal);
