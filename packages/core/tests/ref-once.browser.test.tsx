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

test("one ref on a Timeline and on its item is called once for each, with its own element", () => {
  const { Timeline } = library;
  const { given } = refCalls((ref) => (
    <Timeline ref={ref} class="list">
      <Timeline.Item ref={ref} class="item" />
    </Timeline>
  ));
  const owners = given.map(({ classList }) => (classList.contains("list") ? "list" : "item"));
  expect(owners.sort()).toEqual(["item", "list"]);
});

test("one ref on a Pagination.Root and on its pages is called once for each, with its own element", () => {
  const { Pagination } = library;
  const { given } = refCalls((ref) => (
    <Pagination.Root ref={ref} total={3}>
      <Pagination.Items ref={ref} />
    </Pagination.Root>
  ));
  expect(given.map(({ tagName }) => tagName).sort()).toEqual(["DIV", "NAV"]);
});

test("one ref on an AppShell and on the sections a user can resize is called once for each, with its own element", () => {
  const { AppShell, createAppShellResize } = library;
  const { given } = refCalls((ref) => {
    const resize = createAppShellResize({ navbar: { min: 100 }, header: { min: 40 } });
    return (
      <AppShell
        ref={ref}
        header={{ height: 60 }}
        navbar={{ width: 200, breakpoint: "sm" }}
        resize={resize}
      >
        <AppShell.Header ref={ref} />
        <AppShell.Navbar ref={ref} />
      </AppShell>
    );
  });
  expect(given.map(({ tagName }) => tagName).sort()).toEqual(["DIV", "HEADER", "NAV"]);
});

test("each of two refs on a Tilt and on the OverflowList in it is called once for each element", () => {
  const { OverflowList, Tilt } = library;
  const second: Element[] = [];
  const { given } = refCalls((ref) => {
    const both = [ref, (element: Element) => second.push(element)];
    return (
      <Tilt ref={both} class="card">
        <OverflowList
          ref={both}
          class="list"
          data={["One"]}
          renderItem={(item) => item}
          renderOverflow={() => null}
        />
      </Tilt>
    );
  });
  const owners = given.map(({ classList }) => (classList.contains("card") ? "card" : "list"));
  expect(owners.sort()).toEqual(["card", "list"]);
  expect(new Set(second)).toEqual(new Set(given));
  expect(second).toHaveLength(2);
});

test("one ref on a Scroller and on its two controls is called once for each, with its own element", () => {
  const { given } = refCalls((ref) => (
    <library.Scroller ref={ref} startControlProps={{ ref }} endControlProps={{ ref }}>
      Dishes
    </library.Scroller>
  ));
  expect(given.map(({ tagName }) => tagName).sort()).toEqual(["BUTTON", "BUTTON", "DIV"]);
});

test("each of two refs on a Marquee is called once, with its root", () => {
  const second: Element[] = [];
  const { given } = refCalls((ref) => (
    <library.Marquee ref={[ref, (element: Element) => second.push(element)]} class="news">
      News
    </library.Marquee>
  ));
  expect(given.map(({ classList }) => classList.contains("news"))).toEqual([true]);
  expect(second).toEqual(given);
});
