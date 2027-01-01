import * as stylex from "@stylexjs/stylex";
import { sizeMod } from "#/src/box-mod.ts";
import {
  createModalBase,
  modalLook,
  type ModalPart,
  modalRootDefaults,
  modalRootPropNames,
  type ModalRootOwnProps,
} from "#/src/modal-base.ts";
import { ModalContext } from "#/src/modal-context.ts";
import { OptionalPortal } from "#/src/optional-portal.tsx";
import { modalRootVariables } from "#/src/ModalRoot.variables.ts";
import {
  carrierOf,
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { stableClass } from "#/src/stable-class.ts";
import { useTheme } from "#/src/theme-context.ts";
import { tokens } from "#/src/tokens.stylex.ts";
import { rootVariablesOf, varsResolverOf } from "#/src/vars-resolver.ts";

const styles = stylex.create({
  root: {
    "--mb-padding": "initial",
    "--mb-shadow": "initial",
    "--mb-z-index": "200",
    "--modal-radius": "initial",
    "--modal-size": tokens["--osechi-modal-size-md"],
    "--modal-x-offset": "5vw",
    "--modal-y-offset": "initial",
    display: "contents",
  },
});

const defaultYOffset = "5dvh";

export type ModalRootProps = ElementProps<"div", typeof styles, ModalRootOwnProps, ModalPart>;

const defaults = defaultsOf<ModalRootProps>(modalRootVariables)(modalRootDefaults);

const rootVariables = rootVariablesOf(modalRootVariables, defaults, {
  variables: {
    "modal-size": (given) => (given.size === "auto" ? "fit-content" : given.size),
    "modal-radius": "radius",
    "mb-padding": "padding",
    "mb-shadow": "shadow",
    "mb-z-index": "zIndex",
    "modal-y-offset": (given) =>
      given.yOffset ?? (given.centered === false ? defaultYOffset : undefined),
    "modal-x-offset": "xOffset",
  },
});

export function ModalRoot(rawProps: ModalRootProps) {
  const props = withDefaults(defaults, rawProps);
  const theme = useTheme();
  const base = createModalBase(props, modalLook(props));
  const { root } = createParts(modalRootVariables, styles, props, {
    ...rootVariables,
    mod: () => [sizeMod(props.size), base.layoutMod()],
    keep: ["children", ...modalRootPropNames],
    hiddenByStyle: base.hiddenByStyle,
    keptStyle: base.motion,
  });
  return (
    <OptionalPortal {...props.portalProps} withinPortal={props.withinPortal}>
      <div {...root}>
        <ModalContext
          value={{
            ...base,
            carried: carrierOf("ModalRoot", props, theme, { passesUnstyled: true }),
          }}
        >
          {props.children}
        </ModalContext>
      </div>
    </OptionalPortal>
  );
}

ModalRoot.classes = {
  root: stableClass("ModalRoot", "root"),
  overlay: stableClass("ModalRoot", "overlay"),
  content: stableClass("ModalRoot", "content"),
  header: stableClass("ModalRoot", "header"),
  title: stableClass("ModalRoot", "title"),
  close: stableClass("ModalRoot", "close"),
  body: stableClass("ModalRoot", "body"),
};
ModalRoot.varsResolver = varsResolverOf(modalRootVariables, defaults, rootVariables);
ModalRoot.extend = extend<ModalRootProps>;
ModalRoot.withProps = withProps(ModalRoot);
