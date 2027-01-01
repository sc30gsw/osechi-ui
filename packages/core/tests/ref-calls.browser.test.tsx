import { createComponent, type JSX, render } from "@solidjs/web";
import { type Component, flush } from "solid-js";
import { expect, onTestFinished, test } from "vite-plus/test";
import { type ComponentName, fixtures } from "#/tests/fixtures.ts";
import { library } from "#/tests/font-family.ts";

type Props = Readonly<Record<string, unknown>>;
type Drawn = {
  readonly props: Props;
  readonly carrier?: string;
  readonly carrierProps?: Props;
  readonly within?: ComponentName;
  readonly standalone?: true;
};

const drawnOf = (name: string) => fixtures[name as ComponentName] as Drawn;
const components = new Map(Object.entries(library)) as unknown as ReadonlyMap<
  string,
  Component<Props>
>;
const built = (name: string) => components.get(name) as Component<Props>;
const carrierOf = (name: string) =>
  drawnOf(name).carrier ??
  Object.keys(fixtures).find(
    (carrier) => carrier !== name && Object.values(built(carrier)).includes(built(name)),
  );

function around(name: string, props: Props, children: () => unknown) {
  return createComponent(built(name), {
    ...props,
    get children() {
      return children();
    },
  });
}

function refCalls(view: (ref: (element: Element) => void) => JSX.Element): Element[] {
  const given: Element[] = [];
  const host = document.body.appendChild(document.createElement("div"));
  const dispose = render(() => view((element) => given.push(element)), host);
  onTestFinished(() => {
    dispose();
    host.remove();
  });
  flush();
  return given;
}

test.each(Object.keys(fixtures))("%s calls its ref once", (name) => {
  const { carrierProps, props, standalone, within } = drawnOf(name);
  const carrier = standalone ? undefined : carrierOf(name);
  const given = refCalls((ref) => {
    const own = () => createComponent(built(name), { ...props, ref });
    const inItsItem = () => (within ? around(within, drawnOf(within).props, own) : own());
    return carrier === undefined
      ? own()
      : around(carrier, carrierProps ?? drawnOf(carrier).props, inItsItem);
  });
  expect(given).toHaveLength(1);
});

test("the ref in an Avatar's imageProps is called once, with the picture", () => {
  const given = refCalls((ref) => <library.Avatar src="photo.png" imageProps={{ ref }} />);
  expect(given.map(({ tagName }) => tagName)).toEqual(["IMG"]);
});

test("the ref in a Slider's thumbProps is called once, with the thumb", () => {
  const given = refCalls((ref) => <library.Slider thumbProps={{ ref }} aria-label="Volume" />);
  expect(given.map(({ role }) => role)).toEqual(["slider"]);
});
