import { createComponent, type JSX, render } from "@solidjs/web";
import { createEffect, createRoot, createSignal, createStore, flush, merge, Show } from "solid-js";
import { expect, test } from "vite-plus/test";
import { fixture, looks, unbuilt } from "#/spec/fixtures.ts";
import { orderTiesIn } from "#/spec/order-ties.ts";
import {
  type Fixture,
  givenProps,
  LookDiffers,
  MissingError,
  type Props,
  SpecError,
} from "#/spec/format.ts";
import {
  checkLook,
  enter,
  expected,
  mount,
  resolveProps,
  runCleanups,
  type Scope,
  specTest,
} from "#/spec/runner.ts";
import { sharedSuite } from "#/spec/shared.ts";
import { atRest } from "#/tests/moments.ts";
import { libraryStylesheets, linkedStylesheet } from "../../../tests/support/built-libraries.ts";
import {
  expectingSolidDiagnostic,
  openSolidDiagnosticsGate,
} from "../../../tests/support/solid-diagnostics.ts";

type Cleanup = () => void | Promise<void>;

function scoped(): { readonly scope: Scope; readonly close: () => Promise<void> } {
  const cleanups: Cleanup[] = [];
  return {
    scope: { defer: (cleanup) => void cleanups.push(cleanup) },
    close: () => runCleanups("the scratch scope", cleanups, () => []),
  };
}

function bodyChildren(): number {
  return document.body.children.length;
}

test("the built stylesheet of each library is linked once, before any test runs", () => {
  const links = [...document.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]')].filter(
    ({ href }) => href.endsWith("/dist/styles.css"),
  );

  expect(links.map(({ href }) => href)).toEqual(
    Object.values(libraryStylesheets).map((href) => new URL(href, document.baseURI).href),
  );
  expect(links.filter(({ sheet }) => sheet === null)).toEqual([]);
});

test("a stylesheet that does not load is a SpecError and leaves no link behind", async () => {
  const href = new URL("../dist/no-such-stylesheet.css", import.meta.url).href;

  await expect(linkedStylesheet(href)).rejects.toBeInstanceOf(SpecError);
  expect(document.querySelector(`link[href="${href}"]`)).toBeNull();
});

specTest(
  "a fixture that names a missing export throws its MissingError before anything mounts",
  ({ scope }) => {
    const before = bodyChildren();
    const tree = fixture("Box", {}, [fixture("Button.Groop", {}, "One")]);

    expect(() => mount(scope, tree, "light", "function")).toThrow(MissingError);
    expect(bodyChildren()).toBe(before);
  },
);

specTest(
  "a fixture given withProps on a component with no withProps throws a MissingError naming its withProps before anything mounts",
  ({ scope }) => {
    const before = bodyChildren();
    const tree: Fixture = {
      ...fixture("OsechiProvider", {}, "One"),
      withProps: { "data-fixed": "fixed" },
    };

    expect(() => mount(scope, tree, "light", "function")).toThrow(
      expect.objectContaining({ missing: { export: "OsechiProvider.withProps" } }),
    );
    expect(bodyChildren()).toBe(before);
  },
);

test(
  "every cleanup of a test runs, last deferred first, even when one throws, and the test then fails",
  { tags: ["rule:function-spec-shared-foundations"] },
  async () => {
    const ran: string[] = [];
    const thrown = new Error("the second cleanup throws");
    const cleanups: Cleanup[] = [
      () => void ran.push("first"),
      () => {
        ran.push("second");
        throw thrown;
      },
      () => void ran.push("third"),
    ];

    const closing = runCleanups("three cleanups", cleanups, () => []);

    await expect(closing).rejects.toBeInstanceOf(AggregateError);
    await expect(closing).rejects.toHaveProperty("errors", [thrown]);
    expect(ran).toEqual(["third", "second", "first"]);
  },
);

specTest(
  "a function run inside a fixture reads the contexts of its innermost children, and a fixture with no children has no inside",
  ({ scope }) => {
    const nested = fixture("OsechiProvider", { env: "default" }, [
      fixture("OsechiProvider", { env: "test" }, "Content"),
    ]);
    const { exports, inside } = mount(scope, fixture("Box", {}, [nested]), "light", "function");
    const createEnv = Reflect.get(exports, "createEnv") as () => () => string;

    expect(inside(createEnv)()).toBe("test");
    expect(() => mount(scope, fixture("Box"), "light", "function").inside(() => undefined)).toThrow(
      SpecError,
    );
  },
);

function readUntracked(): void {
  const [count] = createSignal(0);
  const dispose = createRoot((dispose) => {
    createEffect(count, () => {
      count();
    });
    return dispose;
  });
  flush();
  dispose();
}

test("a Solid diagnostic raised while a test closes fails it by its code, beside a cleanup that threw", async () => {
  const gate = openSolidDiagnosticsGate({ exclusive: true });
  const thrown = new Error("a cleanup throws");

  const closing = runCleanups(
    "an untracked read",
    [
      readUntracked,
      () => {
        throw thrown;
      },
    ],
    gate.finishDescribed,
  );

  await expect(closing).rejects.toThrow("STRICT_READ_UNTRACKED");
  await expect(closing).rejects.toHaveProperty("errors.0", thrown);
});

specTest("the scope a spec entry runs in holds Solid's exclusive diagnostics gate", () => {
  expectingSolidDiagnostic("STRICT_READ_UNTRACKED", readUntracked);
});

specTest.fails(
  "an entry that raises a Solid diagnostic it does not allow fails, because its scope reads the gate it opened",
  () => {
    readUntracked();
  },
);

specTest(
  "sharedSuite's renderRoot renders a link through Solid's tracking spread inside Show and createComponent with no Solid diagnostic",
  ({ scope }) => {
    const entry = sharedSuite({
      component: "Button",
      reference: { props: [], parts: ["root"], variables: [], exports: [] },
      fixture: (props) => ({ component: "Button", unbuilt: props }),
      statuses: {
        parts: "holds",
        mod: "holds",
        "mod over the component's data attributes": "holds",
        variant: "holds",
        size: "holds",
        attributes: "holds",
        "classes as a function": "holds",
        "styles as a function": "holds",
        "style as a list": "holds",
        "style as a function": "holds",
        renderRoot: "holds",
        "static classes": "holds",
        "extend and withProps": "holds",
        "theme defaults": "holds",
        "theme classes": "holds",
        "theme styles": "holds",
      },
    }).find(({ about }) => about === "shared renderRoot");
    expect(entry).toBeDefined();
    if (entry === undefined) return;
    const renderRoot = resolveProps(givenProps(entry.fixture)).renderRoot as (
      props: Props,
    ) => JSX.Element;
    expect(typeof renderRoot).toBe("function");

    const [store, setStore] = createStore(
      { class: "osechi-Button-root", "data-test": "one", children: "Save" },
      { shallow: true },
    );
    const root = merge(store, {
      get "data-merged"() {
        return store["data-test"];
      },
    });

    const host = document.createElement("div");
    document.body.append(host);
    scope.defer(() => host.remove());
    const dispose = render(
      () => [
        Show({
          when: renderRoot,
          get children() {
            return createComponent(renderRoot, root);
          },
        }),
        createComponent(renderRoot, root),
      ],
      host,
    );
    scope.defer(dispose);
    flush();

    const links = [...host.querySelectorAll("a")];
    expect(links).toHaveLength(2);
    for (const link of links) {
      expect(link.getAttribute("href")).toBe("#test-link");
      expect(link.classList.contains("osechi-Button-root")).toBe(true);
      expect(link.getAttribute("data-merged")).toBe("one");
      expect(link.textContent).toBe("Save");
      expect(link.hasAttribute("children")).toBe(false);
    }

    setStore((draft) => {
      draft["data-test"] = "two";
    });
    flush();
    for (const link of links) {
      expect(link.getAttribute("data-merged")).toBe("two");
    }
  },
);

specTest(
  "an update that renders another root element is a SpecError, since the root the entry holds is then out of the document",
  ({ scope }) => {
    const rendered = mount(scope, fixture("Button", {}, "Save"), "light", "function");

    expect(rendered.root.localName).toBe("button");
    expect(() => rendered.update({ component: "a" })).toThrow(SpecError);
  },
);

specTest(
  "atWidth runs its check at the width it is given and gives the viewport back after, even when the check throws",
  async ({ scope }) => {
    const { atWidth } = mount(scope, fixture("Box", {}, "Content"), "light", "function");
    const before = window.innerWidth;
    const seen: number[] = [];

    await atWidth(before + 101, () => {
      seen.push(window.innerWidth);
    });
    await expect(
      atWidth(before + 57, () => {
        seen.push(window.innerWidth);
        throw new Error("check failed");
      }),
    ).rejects.toThrow("check failed");

    expect(seen).toEqual([before + 101, before + 57]);
    expect(window.innerWidth).toBe(before);
  },
);

specTest(
  "atWidth inside another atWidth gives back the width the outer one set",
  async ({ scope }) => {
    const { atWidth } = mount(scope, fixture("Box", {}, "Content"), "light", "function");
    const before = window.innerWidth;
    const seen: number[] = [];

    await atWidth(before + 101, async () => {
      await atWidth(before + 57, () => {
        seen.push(window.innerWidth);
      });
      seen.push(window.innerWidth);
    });

    expect(seen).toEqual([before + 57, before + 101]);
    expect(window.innerWidth).toBe(before);
  },
);

specTest("a function fixture's provider keeps the scheme props it is given", ({ scope }) => {
  const given: Fixture = {
    ...fixture("Box", {}, "Content"),
    provider: { props: { forceColorScheme: "dark" } },
  };

  const { container, exports } = mount(scope, given, "light", "function");

  expect(container.getAttribute(String(exports.colorSchemeAttribute))).toBe("dark");
});

test("a fixture's pageDir is the dir of <html> while its entry runs, and the earlier dir comes back", async () => {
  const html = document.documentElement;
  for (const before of [null, "ltr"]) {
    if (before === null) html.removeAttribute("dir");
    else html.setAttribute("dir", before);
    const { scope, close } = scoped();

    mount(scope, { ...fixture("Box", {}, "One"), pageDir: "rtl" }, "light", "function");
    expect(html.getAttribute("dir")).toBe("rtl");
    html.setAttribute("dir", "auto");
    await close();

    expect(html.getAttribute("dir")).toBe(before);
  }
  html.removeAttribute("dir");
});

specTest("a look entry's scheme reaches its provider as the forced scheme", ({ scope }) => {
  const given = { ...fixture("Box", {}, "Content"), provider: { props: {} } };

  const { container, exports } = mount(scope, given, "dark", "look");

  expect(container.getAttribute(String(exports.colorSchemeAttribute))).toBe("dark");
});

test("the portal node that a component of a fixture makes in the page leaves with the fixture", async () => {
  const portals = () => document.querySelectorAll("[data-osechi-shared-portal-node]").length;
  const { scope, close } = scoped();
  mount(scope, fixture("Autocomplete", { label: "City" }), "light", "function");
  await atRest();
  expect(portals()).toBe(1);
  await close();
  expect(portals()).toBe(0);
});

test("an expected value that reads a custom property, in any case, is a SpecError", () => {
  expect(() => expected("color", "VAR(--osechi-color-blue-6)")).toThrow(SpecError);
  expect(() => expected("color", "var(--osechi-color-blue-6)")).toThrow(SpecError);
});

test(
  "an expected value the engine does not take for the property is a SpecError, even where a probe's baseline would answer",
  { tags: ["rule:look-spec-component-packages"] },
  () => {
    expect(() => expected("outline-style", "wavy")).toThrow(SpecError);
    expect(() => expected("opacity", "half")).toThrow(SpecError);
  },
);

test("an expected value that follows its context's font, colour or size is a SpecError", () => {
  expect(() => expected("font-size", "2em")).toThrow(SpecError);
  expect(() => expected("outline-color", "currentcolor")).toThrow(SpecError);
  expect(() => expected("height", "50%")).toThrow(SpecError);
  expect(expected("height", "2.5rem").computed).toBe("40px");
});

specTest(
  "a pending look's expected value is read before its fixture mounts, so a wrong value fails whatever the entry waits on",
  async ({ scope }) => {
    const entry = {
      fixture: fixture("Button.Group", {}, "One"),
      property: "color",
      value: "VAR(--osechi-color-blue-6)",
      status: { until: "Button 22", fails: { export: "Button.Group" } },
    } as const;

    await expect(checkLook(scope, entry)).rejects.toBeInstanceOf(SpecError);
  },
);

specTest(
  "a look of a pseudo-element passes only where its layer is drawn",
  { tags: ["rule:look-spec-component-packages"] },
  async ({ scope }) => {
    const layer = { pseudo: "::before" } as const;
    const still = (visible: boolean) =>
      looks(fixture("Skeleton", { visible }), "animation-name", "none", undefined, layer);

    await expect(checkLook(scope, still(true))).resolves.toBeUndefined();
    await expect(checkLook(scope, still(false)), "no content").rejects.toBeInstanceOf(LookDiffers);
    await expect(
      checkLook(
        scope,
        looks(
          fixture("Divider", { label: "Or", labelPosition: "left" }),
          "animation-name",
          "none",
          undefined,
          { ...layer, at: { part: "label" } },
        ),
      ),
      "display none",
    ).rejects.toBeInstanceOf(LookDiffers);
  },
);

specTest(
  "a shadow holds by the layers it paints, so a transparent layer counts for nothing and any other for something",
  async ({ scope }) => {
    const painted = "0 0 0 1px oklch(0 0 0 / 0.04)";
    const drawn = `${painted}, inset 0 0 1px 0 oklch(1 0 0 / 0)`;
    const shadow = (value: string) =>
      looks(fixture("Paper", { shadow: drawn }, "Content"), "box-shadow", value);

    await expect(checkLook(scope, shadow(painted))).resolves.toBeUndefined();
    await expect(checkLook(scope, shadow("none"))).rejects.toBeInstanceOf(LookDiffers);
    await expect(
      checkLook(scope, shadow(`${painted}, inset 0 0 1px 0 oklch(1 0 0 / 0.3)`)),
    ).rejects.toBeInstanceOf(LookDiffers);
  },
);

specTest(
  "a shadow of an opaque colour holds only for its own colour, and transparent layers alone are no shadow",
  async ({ scope }) => {
    const shadow = (drawn: string, value: string) =>
      looks(fixture("Paper", { shadow: drawn }, "Content"), "box-shadow", value);

    await expect(
      checkLook(scope, shadow("0 1px 2px 0 rgb(0, 0, 0)", "0 1px 2px 0 rgb(255, 0, 0)")),
    ).rejects.toBeInstanceOf(LookDiffers);
    await expect(
      checkLook(scope, shadow("0 1px 2px 0 rgba(0, 0, 0, 0)", "none")),
    ).resolves.toBeUndefined();
  },
);

specTest("a part reads its stable class from the build", ({ scope }) => {
  const { root, parts, classOf } = mount(scope, fixture("Button", {}, "Save"), "light", "look");

  expect(parts()).toEqual(["inner", "label", "root"]);
  expect(root.classList.contains(classOf({ part: "root" }))).toBe(true);
  expect(parts("TabsTab")).toEqual([]);
});

specTest(
  "a hovered or pressed part is let go once the test ends, so the next mount is neither",
  async () => {
    for (const state of ["hover", "pressed"] as const) {
      const first = scoped();
      try {
        const { root } = mount(first.scope, fixture("Button", {}, "Save"), "light", "look");
        await enter(first.scope, state, root);
      } finally {
        await first.close();
      }

      const second = scoped();
      try {
        const next = mount(second.scope, fixture("Button", {}, "Save"), "light", "look");
        await atRest();

        expect(next.root.matches(":hover"), `after ${state}`).toBe(false);
        expect(next.root.matches(":active"), `after ${state}`).toBe(false);
      } finally {
        await second.close();
      }
    }
  },
);

specTest(
  "the keyboard reaches a part after the page around the test has taken the focus",
  async ({ scope }) => {
    const { root } = mount(scope, fixture("Button", {}, "Save"), "light", "look");
    window.parent.focus();
    expect(document.hasFocus()).toBe(false);

    await enter(scope, "focus-visible", root);

    expect(document.activeElement).toBe(root);
  },
);

specTest(
  "a fixture with a nested object prop mounts without untracked store reads",
  ({ scope }) => {
    const readsNested = (p: { nested?: { label: string } }) => {
      const span = document.createElement("span");
      createEffect(
        () => p.nested,
        (nested) => {
          span.textContent = nested?.label ?? "";
        },
      );
      return span;
    };
    const rendered = mount(
      scope,
      unbuilt("Box", { component: readsNested, nested: { label: "ok" } }),
      "light",
      "function",
    );
    flush();
    expect(rendered.root.textContent).toBe("ok");
  },
);

specTest(
  "an update given a place reaches the component written there, the root being 0, and a place the fixture does not have is a SpecError",
  ({ scope }) => {
    const tree = fixture("Box", { id: "zero" }, [
      fixture("Box", { id: "one" }, [fixture("Box", { id: "two" })]),
      fixture("Box", { id: "three" }),
    ]);
    const rendered = mount(scope, tree, "light", "function");
    const ids = () => [...rendered.container.querySelectorAll("[id]")].map((element) => element.id);
    expect(ids()).toEqual(["zero", "one", "two", "three"]);
    rendered.update({ id: "changed" }, 2);
    expect(ids()).toEqual(["zero", "one", "changed", "three"]);
    rendered.update({ id: "last" }, 3);
    rendered.update({ id: "first" });
    expect(ids()).toEqual(["first", "one", "changed", "last"]);
    expect(() => rendered.update({}, 4)).toThrow(SpecError);
  },
);

specTest(
  "a fixture beside the entry's own takes its own updates, and unmount takes away what it rendered and no more",
  ({ scope }) => {
    const rendered = mount(scope, fixture("Box", { id: "own" }, "Own"), "light", "function");
    const beside = rendered.beside(fixture("Box", { id: "beside" }, "Beside"));
    const shown = () => rendered.container.querySelector("#beside, #changed");

    expect(shown()?.textContent).toBe("Beside");
    beside.update({ id: "changed" });
    expect(shown()?.id).toBe("changed");
    expect(rendered.root.id).toBe("own");
    beside.unmount();
    expect(shown()).toBeNull();
    expect(rendered.root.isConnected).toBe(true);
  },
);

test("two compiled classes on one element that set one property to two values in one place fail the test, and two places or one value do not", async () => {
  const styles = document.createElement("style");
  styles.textContent = `@layer components {
    .sx-tie-red { color: red }
    .sx-tie-blue { color: blue }
    .sx-tie-red-again { color: red }
    .sx-tie-hover:hover { color: blue }
  }`;
  document.head.append(styles);
  const closed = async (className: string) => {
    const { scope, close } = scoped();
    mount(scope, fixture("Box", { class: className }, "One"), "light", "function");
    await close();
  };
  try {
    await expect(closed("sx-tie-red sx-tie-blue")).rejects.toThrow("takes red and blue");
    await closed("sx-tie-red sx-tie-red-again sx-tie-hover");
  } finally {
    styles.remove();
  }
});

test("a class of the base stylesheet, which loads first, ties only with a class that the whole stylesheet puts before it", () => {
  const styles = document.createElement("style");
  styles.textContent = `@layer components {
    .sx-tie-red { color: red }
    .sx-tie-blue { color: blue }
    .sx-tie-green { color: green }
  }`;
  const element = document.createElement("p");
  element.className = "sx-tie-blue sx-tie-red";
  document.head.append(styles);
  try {
    expect(orderTiesIn(element, new Set(["sx-tie-red"]))).toEqual([]);
    expect(orderTiesIn(element, new Set(["sx-tie-blue"]))).toHaveLength(1);
    element.classList.add("sx-tie-green");
    expect(orderTiesIn(element, new Set(["sx-tie-red"]))).toHaveLength(1);
  } finally {
    styles.remove();
  }
});
