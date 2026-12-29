import { type JSX, renderToString } from "@solidjs/web";
import { afterEach, expect, test, vi } from "vite-plus/test";
import { OsechiProvider, Stat } from "#/dist/index.js";
import { elementsOf } from "#/tests/markup.ts";

const rendered = (view: () => JSX.Element) =>
  renderToString(() => <OsechiProvider>{view()}</OsechiProvider>);

const classesIn = (html: string) =>
  elementsOf(html).flatMap(({ attributes }) =>
    String(Object.fromEntries(attributes).class)
      .split(" ")
      .filter((name) => /^osechi-Stat(?:Icon|Label|Value)?-(?:root|body)$/.test(name)),
  );

afterEach(() => {
  vi.useRealTimers();
});

test("the server puts a Stat.Icon before the body, wherever it stands in the children", () => {
  const html = rendered(() => (
    <Stat>
      <Stat.Label>Revenue</Stat.Label>
      <Stat.Icon>i</Stat.Icon>
      <Stat.Value>1,340</Stat.Value>
    </Stat>
  ));
  expect(classesIn(html)).toEqual([
    "osechi-Stat-root",
    "osechi-StatIcon-root",
    "osechi-Stat-body",
    "osechi-StatLabel-root",
    "osechi-StatValue-root",
  ]);
});

test("the server writes the time left of a Stat.Countdown", () => {
  vi.useFakeTimers({ now: 1_000_000 });
  const html = rendered(() => <Stat.Countdown label="Ends in" value={1_065_000} />);
  expect(html).toContain("00:01:05");
});
