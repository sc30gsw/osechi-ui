import type { JSX } from "@solidjs/web";
import { Show, untrack } from "solid-js";
import { Portal, type PortalProps } from "#/src/portal.tsx";
import { defaultsOf, extend, withDefaults, withProps } from "#/src/parts.ts";

export type OptionalPortalProps = PortalProps & {
  /** `false` renders the children in place, with no portal. */
  withinPortal?: boolean;
};

const defaults = defaultsOf<OptionalPortalProps>("OptionalPortal")({ withinPortal: true });

export function OptionalPortal(rawProps: OptionalPortalProps): JSX.Element {
  const props = withDefaults(defaults, rawProps);
  return (
    <Show when={props.withinPortal} fallback={props.children}>
      <Portal
        target={props.target}
        reuseTargetNode={props.reuseTargetNode}
        class={props.class}
        style={props.style}
        id={props.id}
        ref={(node) => untrack(() => props.ref)?.(node)}
      >
        {props.children}
      </Portal>
    </Show>
  );
}

OptionalPortal.extend = extend<OptionalPortalProps>;
OptionalPortal.withProps = withProps(OptionalPortal);
