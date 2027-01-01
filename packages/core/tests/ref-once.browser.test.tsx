import type { JSX } from "@solidjs/web";
import { expect, test } from "vite-plus/test";
import { fixtures } from "#/tests/fixtures.ts";
import {
  builtComponent,
  fixtureNames,
  fixtureView,
  inThePage,
  library,
} from "#/tests/fixture-view.ts";

const controls = fixtureNames.filter(
  (name) => (fixtures[name] as { controlPart?: string }).controlPart === "input",
);

function refCalls(view: (ref: (element: Element) => void) => JSX.Element) {
  const given: Element[] = [];
  const host = inThePage(() => view((element) => given.push(element)));
  return { given, host };
}

test.each(fixtureNames)("%s calls its ref once", (name) => {
  const { given } = refCalls((ref) => fixtureView(name, { ref }));
  expect(given).toHaveLength(1);
});

test.each(["Splitter", "Timeline", "TimelineItem"] as const)(
  "%s calls its ref once, with its own element",
  (name) => {
    const { given, host } = refCalls((ref) => fixtureView(name, { ref }));
    const { root } = Reflect.get(builtComponent(name), "classes");
    expect(given).toEqual([host.querySelector(`.${root}`)]);
  },
);

test.each(controls)("%s calls its ref with its form control", (name) => {
  const { given, host } = refCalls((ref) => fixtureView(name, { ref }));
  const { input } = Reflect.get(builtComponent(name), "classes");
  expect(given).toEqual([host.querySelector(`.${input}`)]);
});

test("the ref in an Avatar's imageProps is called once, with the picture", () => {
  const { given } = refCalls((ref) => <library.Avatar src="photo.png" imageProps={{ ref }} />);
  expect(given.map(({ tagName }) => tagName)).toEqual(["IMG"]);
});

test("the ref in a Slider's thumbProps is called once, with the thumb", () => {
  const { given } = refCalls((ref) => <library.Slider thumbProps={{ ref }} aria-label="Volume" />);
  expect(given.map(({ role }) => role)).toEqual(["slider"]);
});
