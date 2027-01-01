import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { expect, test } from "vite-plus/test";
import { openSolidDiagnosticsGate } from "../../../tests/support/solid-diagnostics.ts";
import type * as Library from "#/src/index.ts";
import { shown } from "#/tests/popover-pages.tsx";

const drawer = "UnstyledButton";

const { Burger, OsechiProvider } = (await import("#/dist/index.js")) as typeof Library;

test("a Burger follows its own attributes and the ones a theme gives what draws it, with no Solid diagnostic", () => {
  const diagnostics = openSolidDiagnosticsGate();
  const host = document.createElement("div");
  document.body.append(host);
  const [own, setOwn] = createSignal<string>();
  const [themed, setThemed] = createSignal("theme");
  const theme = () => ({
    components: { [drawer]: { defaultProps: { attributes: { root: { lang: themed() } } } } },
  });
  const dispose = render(
    () => (
      <OsechiProvider theme={theme()}>
        <Burger opened={false} attributes={{ root: { lang: own() } }} />
      </OsechiProvider>
    ),
    host,
  );
  try {
    const lang = () => host.querySelector("button")?.getAttribute("lang");
    expect(lang()).toBe("theme");
    setOwn("own");
    flush();
    expect(lang()).toBe("own");
    setOwn(undefined);
    setThemed("changed");
    flush();
    expect(lang()).toBe("changed");
    expect(diagnostics.rotateDescribed()).toEqual([]);
  } finally {
    dispose();
    host.remove();
    diagnostics.finish();
  }
});

test("a Burger has the attributes it is given, and those its theme entry gives, when the theme gives what draws it none", () => {
  const theme = {
    components: { Burger: { defaultProps: { attributes: { root: { lang: "theme" } } } } },
  };
  using page = shown(() => (
    <OsechiProvider theme={theme}>
      <Burger opened={false} />
      <Burger opened={false} attributes={{ root: { lang: "own" } }} />
    </OsechiProvider>
  ));
  const languages = [...page.host.querySelectorAll("button")].map(({ lang }) => lang);
  expect(languages).toEqual(["theme", "own"]);
});
