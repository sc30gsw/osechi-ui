import { createMemo, createSignal, flush, Loading, onCleanup } from "solid-js";
import { afterEach, expect, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import { openSolidDiagnosticsGate } from "../../../tests/support/solid-diagnostics.ts";
import { atRest } from "#/tests/moments.ts";
import { library, shown } from "#/tests/popover-pages.tsx";

const { NavLink } = library;

const gate = openSolidDiagnosticsGate();
afterEach(() => expect(gate.rotateDescribed()).toEqual([]));

function counted() {
  const seen = { created: 0, disposed: 0 };
  const Child = () => {
    seen.created += 1;
    onCleanup(() => {
      seen.disposed += 1;
    });
    return <NavLink data-testid="child" href="#child" label="Child" />;
  };
  return { seen, Child };
}

const stateOf = (page: ReturnType<typeof shown>) =>
  page.get("target").getAttribute("aria-expanded");

test("closed nested links that are not kept are created when they open and disposed once they have closed", async () => {
  const { seen, Child } = counted();
  using page = shown(() => (
    <NavLink data-testid="target" label="Reports" keepMounted={false}>
      <Child />
    </NavLink>
  ));
  await atRest();
  expect(seen, "closed").toEqual({ created: 0, disposed: 0 });
  expect(stateOf(page), "aria-expanded").toBe("false");
  expect(page.get("target").localName, "the root").toBe("button");
  expect(page.get("target").querySelector(".osechi-NavLink-chevron"), "chevron").not.toBeNull();

  page.get("target").click();
  await expect.poll(() => seen).toEqual({ created: 1, disposed: 0 });
  expect(page.find("child"), "the child").not.toBeNull();
  await atRest();

  page.get("target").click();
  await expect.poll(() => stateOf(page)).toBe("false");
  await expect
    .poll(async () => {
      await atRest();
      return seen;
    })
    .toEqual({ created: 1, disposed: 1 });
  expect(page.find("child"), "the child after").toBeNull();
});

test("nested links that keepMounted false takes out at a close stay until the panel has closed", async () => {
  const { seen, Child } = counted();
  using page = shown(() => (
    <NavLink data-testid="target" label="Reports" keepMounted={false} defaultOpened>
      <Child />
    </NavLink>
  ));
  await atRest();
  expect(seen).toEqual({ created: 1, disposed: 0 });
  page.get("target").click();
  flush();
  expect(stateOf(page)).toBe("false");
  expect(page.find("child"), "while it closes").not.toBeNull();
  expect(seen).toEqual({ created: 1, disposed: 0 });
  await atRest();
  await expect.poll(() => seen).toEqual({ created: 1, disposed: 1 });
});

test("a closed nested link that would suspend is not asked for, so the link shows", async () => {
  let asked = 0;
  const Late = () => {
    const label = createMemo(() => {
      asked += 1;
      return new Promise<string>(() => undefined);
    });
    return <NavLink href="#late" label={label()} />;
  };
  using page = shown(() => (
    <Loading fallback={<p data-testid="fallback">Loading</p>}>
      <NavLink data-testid="target" label="Reports" keepMounted={false}>
        <Late />
      </NavLink>
    </Loading>
  ));
  await atRest();
  expect(page.find("target"), "the link").not.toBeNull();
  expect(page.find("fallback"), "the fallback").toBeNull();
  expect(asked, "requests").toBe(0);
});

test("presses while a nested link loads leave the link usable, and it opens once the load ends", async () => {
  const { promise, resolve } = Promise.withResolvers<string>();
  const Late = () => {
    const label = createMemo(() => promise);
    return <NavLink data-testid="child" href="#late" label={label()} />;
  };
  using page = shown(() => (
    <Loading fallback={<p>Loading</p>}>
      <NavLink data-testid="target" label="Reports" keepMounted={false}>
        <Late />
      </NavLink>
    </Loading>
  ));
  await atRest();
  for (let press = 0; press < 3; press += 1) await userEvent.click(page.get("target"));
  resolve("Late");
  await expect.poll(() => stateOf(page)).toBe("true");
  await expect.poll(() => page.find("child")?.textContent).toBe("Late");
});

test("nested links that turn out to render nothing show a chevron while they are closed, and none once they open", async () => {
  const [some, setSome] = createSignal(false);
  using page = shown(() => (
    <NavLink data-testid="target" label="Reports" keepMounted={false}>
      {some() ? "Nested links" : undefined}
    </NavLink>
  ));
  await atRest();
  const chevron = () => page.get("target").querySelector(".osechi-NavLink-chevron");
  expect(chevron(), "closed").not.toBeNull();
  page.get("target").click();
  await expect.poll(chevron).toBeNull();
  expect(stateOf(page), "aria-expanded").toBeNull();
  setSome(true);
  await expect.poll(() => stateOf(page)).toBe("true");
});

test("a link whose nested links turn out to render nothing keeps the focus when a key opens it", async () => {
  using page = shown(() => (
    <NavLink data-testid="target" label="Reports" keepMounted={false}>
      {false}
    </NavLink>
  ));
  await atRest();
  page.get("target").focus();
  await userEvent.keyboard("{Enter}");
  await expect.poll(() => stateOf(page)).toBeNull();
  expect(document.activeElement).toBe(page.get("target"));
});

test.for([
  ["component", { component: (props: object) => <a {...props} aria-current="page" /> }],
  ["renderRoot", { renderRoot: (props: object) => <a {...props} aria-current="page" /> }],
] as const)(
  "a rail link that its %s makes the current page paints its left section as an active one",
  async ([, given]) => {
    using page = shown(() => (
      <>
        <NavLink data-testid="active" variant="rail" active label="Reports" leftSection="L" />
        <NavLink data-testid="current" variant="rail" label="Reports" leftSection="L" {...given} />
      </>
    ));
    const icon = (name: string) => {
      const section = page.get(name).querySelector(".osechi-NavLink-section");
      if (section === null) throw new Error(`${name} has no left section.`);
      return getComputedStyle(section).color;
    };
    expect(page.get("current").getAttribute("aria-current")).toBe("page");
    expect(icon("current")).toBe(icon("active"));
    expect(icon("current")).not.toBe(getComputedStyle(page.get("current")).color);
  },
);
