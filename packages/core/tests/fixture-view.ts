import { createComponent, type JSX, render } from "@solidjs/web";
import { type Component, flush } from "solid-js";
import { onTestFinished } from "vite-plus/test";
import type { LibraryExports } from "../../../scripts/library-exports.ts";
import { type ComponentName, fixtures } from "#/tests/fixtures.ts";
import { builtLibraries } from "../../../tests/support/built-libraries.ts";

type Exported = keyof LibraryExports;
type Props = Readonly<Record<string, unknown>>;
type Drawn = {
  readonly props: Props;
  readonly carrier?: Exported;
  readonly carrierProps?: Props;
  readonly within?: Exported;
  readonly withinProps?: Props;
  readonly standalone?: true;
};

export const library = await builtLibraries<LibraryExports>();

export const fixtureNames = Object.keys(fixtures) as ComponentName[];
const drawnOf = (name: Exported): Drawn =>
  Object.hasOwn(fixtures, name) ? fixtures[name as ComponentName] : { props: {} };

export const builtComponent = (name: Exported): Component<Props> =>
  library[name] as unknown as Component<Props>;

function carrierOf(name: ComponentName): Exported | undefined {
  const { carrier, standalone } = drawnOf(name);
  if (standalone) return undefined;
  return (
    carrier ??
    fixtureNames.find(
      (other) =>
        other !== name && Object.values(builtComponent(other)).includes(builtComponent(name)),
    )
  );
}

function around(name: Exported, props: Props, children: () => JSX.Element): JSX.Element {
  return createComponent(builtComponent(name), {
    ...props,
    get children() {
      return children();
    },
  });
}

function within(name: Exported, children: () => JSX.Element): JSX.Element {
  const { within: parent, withinProps } = drawnOf(name);
  return parent === undefined
    ? children()
    : within(parent, () => around(parent, withinProps ?? drawnOf(parent).props, children));
}

export function fixtureView(name: ComponentName, given: Props): JSX.Element {
  const { carrierProps, props } = drawnOf(name);
  const carrier = carrierOf(name);
  const own = () => createComponent(builtComponent(name), { ...props, ...given });
  return carrier === undefined
    ? own()
    : around(carrier, carrierProps ?? drawnOf(carrier).props, () => within(name, own));
}

export function inThePage(view: () => JSX.Element): HTMLElement {
  const host = document.body.appendChild(document.createElement("div"));
  const dispose = render(view, host);
  onTestFinished(() => {
    dispose();
    host.remove();
  });
  flush();
  return host;
}
