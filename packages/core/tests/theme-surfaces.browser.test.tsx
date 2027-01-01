import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { afterAll, beforeAll, expect, onTestFinished, test } from "vite-plus/test";
import { testColours } from "#/spec/fixtures.ts";
import type * as Library from "#/src/index.ts";

const library = (await import("#/dist/index.js")) as typeof Library;

const stylesheet = document.createElement("link");

beforeAll(async () => {
  stylesheet.rel = "stylesheet";
  stylesheet.href = new URL("../dist/styles.css", import.meta.url).href;
  const loaded = new Promise((resolve, reject) => {
    stylesheet.addEventListener("load", resolve);
    stylesheet.addEventListener("error", reject);
  });
  document.head.append(stylesheet);
  await loaded;
});

afterAll(() => stylesheet.remove());

const { olive, salmon } = testColours;
const {
  Box,
  Card,
  Checkbox,
  Code,
  Fieldset,
  OsechiProvider,
  Paper,
  Pill,
  Progress,
  Radio,
  RingProgress,
  Switch,
  TextInput,
  Typography,
} = library;

type Scheme = "light" | "dark";

function Parts(props: { scheme: Scheme }) {
  return (
    <div data-osechi-color-scheme={props.scheme}>
      <Box data-part="page" bg="surface-page" />
      <Paper data-part="paper">Rice</Paper>
      <Box data-part="panel" bg="surface-panel" />
      <Box data-part="panel-2" bg="surface-panel-2" />
      <Box data-part="sunken" bg="surface-sunken" />
      <Box data-part="muted" bg="surface-muted" />
      <Card data-holder="card">
        <TextInput aria-label="Dish in a Card" />
      </Card>
      <Fieldset data-holder="fieldset" legend="Rice">
        <Checkbox aria-label="Rice in a Fieldset" />
      </Fieldset>
      <Code data-part="code">rice</Code>
      <Typography>
        <code data-part="written code">rice</code>
        <pre data-part="written block">rice</pre>
      </Typography>
      <Pill data-part="pill">Rice</Pill>
      <Box data-part="input" bg="surface-input" />
      <TextInput data-part="field" aria-label="Dish" />
      <TextInput data-part="filled field" variant="filled" aria-label="Dish" />
      <Checkbox data-part="checkbox" aria-label="Rice" />
      <Radio data-part="radio" aria-label="Rice" />
      <Switch attributes={{ track: { "data-part": "switch" } }} aria-label="Rice" />
      <Progress.Root data-part="progress">
        <Progress.Section value={40} aria-label="Cooked" />
      </Progress.Root>
      <RingProgress sections={[]} attributes={{ curve: { "data-part": "ring" } }} />
      <Box data-part="track" bg="track" />
      <Box data-part="success" bg="success" />
    </div>
  );
}

function inSrgb(colour: string): string {
  const canvas = new OffscreenCanvas(1, 1).getContext("2d", { willReadFrequently: true });
  if (canvas === null) throw new Error("the browser gives no 2d canvas");
  canvas.fillStyle = colour;
  canvas.fillRect(0, 0, 1, 1);
  const [red, green, blue, alpha] = canvas.getImageData(0, 0, 1, 1).data;
  return alpha === 255 ? `rgb(${red}, ${green}, ${blue})` : `see-through ${alpha}`;
}

type Shown = Readonly<Record<string, string>>;

function shownWith(
  theme: unknown,
  scheme: Scheme = "light",
  inner?: () => unknown,
  inherit = true,
): Shown {
  const { read, dispose } = mounted(() => theme, scheme, inner, inherit);
  const shown = read();
  dispose();
  return shown;
}

function mounted(
  theme: () => unknown,
  scheme: Scheme = "light",
  inner?: () => unknown,
  inherit = true,
) {
  const host = document.createElement("div");
  host.className = "themed";
  const still = document.createElement("style");
  still.textContent = ".themed * { transition: none !important }";
  document.body.append(host, still);
  const unmount = render(
    () => (
      <OsechiProvider theme={theme() as Library.OsechiTheme} cssVariablesSelector=".themed">
        {inner === undefined ? (
          <Parts scheme={scheme} />
        ) : (
          <OsechiProvider
            theme={inner() as Library.OsechiTheme}
            inherit={inherit}
            cssVariablesSelector=".themed-inside"
          >
            <div class="themed-inside">
              <Parts scheme={scheme} />
            </div>
          </OsechiProvider>
        )}
      </OsechiProvider>
    ),
    host,
  );
  const dispose = () => {
    unmount();
    host.remove();
    still.remove();
  };
  const read = (): Shown =>
    Object.fromEntries(
      [...host.querySelectorAll<HTMLElement>("[data-part]")].map((part) => {
        const name = part.dataset["part"] ?? "";
        const field = part.matches("input") ? part : part.querySelector("input");
        const { backgroundColor, stroke } = getComputedStyle(field ?? part);
        return [name, inSrgb(part.matches("circle") ? stroke : backgroundColor)];
      }),
    );
  return { host, read, dispose };
}

const tag = { tags: ["rule:theme-surfaces"] };

const readers = {
  page: ["page", "radio"],
  panel: ["paper", "panel", "input", "field", "checkbox"],
  panel2: ["panel-2"],
  sunken: ["sunken"],
  muted: ["muted", "code", "written code", "written block", "pill"],
  input: ["input", "field", "checkbox", "radio"],
} as const;

test(
  "each surface of a scheme paints its style prop and the parts that read it, and leaves the other parts and the other scheme",
  tag,
  () => {
    for (const [surface, parts] of Object.entries(readers)) {
      for (const scheme of ["light", "dark"] as const) {
        const theme = { surfaces: { [scheme]: { [surface]: olive } } };
        const plain = shownWith({}, scheme);
        const other = scheme === "light" ? "dark" : "light";
        const named = Object.fromEntries(parts.map((part) => [part, olive]));
        expect(shownWith(theme, scheme), `${surface}, ${scheme}`).toEqual({
          ...plain,
          ...named,
        });
        expect(shownWith(theme, other), `${surface} of the other scheme`).toEqual(
          shownWith({}, other),
        );
      }
    }
  },
);

test("an inner theme changes only the surfaces it gives, in the schemes it gives", tag, () => {
  const outer = { surfaces: { light: { page: olive, panel: olive }, dark: { page: olive } } };
  const inner = { surfaces: { light: { panel: salmon }, dark: { page: null } } };
  const light = shownWith(outer, "light", () => inner);
  expect(light).toMatchObject({ page: olive, paper: salmon });
  expect(shownWith(outer, "dark", () => inner)).toMatchObject({ page: olive });
  const darkPage = { surfaces: { dark: { page: salmon } } };
  expect(shownWith(outer, "light", () => darkPage)).toMatchObject({ page: olive });
});

test(
  "the surfaces follow the theme as it changes, and a value CSS cannot hold writes nothing",
  tag,
  () => {
    const [page, setPage] = createSignal<unknown>(olive);
    const plain = shownWith({});
    const { read, dispose } = mounted(() => ({ surfaces: { light: { page: page() } } }));
    onTestFinished(dispose);
    expect(read()).toMatchObject({ page: olive });
    setPage(salmon);
    flush();
    expect(read()).toMatchObject({ page: salmon });
    for (const none of [null, undefined, "", "red; color: red", 3]) {
      setPage(none);
      flush();
      expect(read(), String(none)).toEqual(plain);
    }
  },
);

test(
  "a provider with inherit={false} has the library's surfaces, whatever the outer theme gives",
  tag,
  () => {
    const every = {
      page: olive,
      panel: olive,
      panel2: olive,
      sunken: olive,
      muted: olive,
      input: olive,
    };
    const outer = { surfaces: { light: every, dark: every } };
    for (const scheme of ["light", "dark"] as const) {
      expect(
        shownWith(outer, scheme, () => ({}), false),
        scheme,
      ).toEqual(shownWith({}, scheme));
    }
  },
);

test(
  "the monochrome tints follow the page of an inner theme under a black of the outer one",
  tag,
  () => {
    const tintOf = (page: string) => {
      const { host, dispose } = mounted(
        () => ({ black: "#003" }),
        "light",
        () => ({
          surfaces: { light: { page } },
        }),
      );
      const box = host.querySelector("[data-part]");
      const tint = box && getComputedStyle(box).getPropertyValue("--osechi-color-monochrome-1");
      dispose();
      return tint;
    };
    expect(tintOf(olive)).toContain("128, 128, 0");
    expect(tintOf(salmon)).toContain("250, 128, 114");
  },
);

test("a palette of the theme named as a surface keeps the name for itself", tag, () => {
  const colors = { "surface-page": Array.from({ length: 10 }, () => salmon) };
  expect(shownWith({ colors })).toMatchObject({ page: salmon });
});

test(
  "the track and success tokens repaint the empty part of a Progress and a RingProgress and a success colour where the app sets them",
  tag,
  () => {
    const { host, read, dispose } = mounted(() => ({}));
    onTestFinished(dispose);
    const plain = read();
    expect(plain.track).toBe(plain.progress);
    host.style.setProperty("--osechi-color-track", olive);
    host.style.setProperty("--osechi-color-success", salmon);
    expect(read()).toEqual({
      ...plain,
      progress: olive,
      ring: olive,
      switch: olive,
      track: olive,
      success: salmon,
    });
  },
);

function fieldInACardWith(surfaces: unknown, scheme: Scheme) {
  const { host, dispose } = mounted(() => ({ surfaces }), scheme);
  const card = host.querySelector("[data-holder=card]");
  const field = card?.querySelector("input");
  if (!card || !field) throw new Error("the scene has no field in a Card");
  const { backgroundColor, boxShadow } = getComputedStyle(field);
  const line = /^(.+\)) 0px 0px 0px 1px inset$/.exec(boxShadow)?.[1];
  if (line === undefined) throw new Error(`the field has no line: ${boxShadow}`);
  const shown = {
    card: inSrgb(getComputedStyle(card).backgroundColor),
    field: inSrgb(backgroundColor),
    line: inSrgb(line),
  };
  dispose();
  return shown;
}

test(
  "a field in a Card is a shade off the panel of the theme, and the input of the theme paints it with a thin line around it",
  tag,
  () => {
    for (const scheme of ["light", "dark"] as const) {
      const followed = fieldInACardWith({ [scheme]: { panel: olive } }, scheme);
      expect(followed.card, scheme).toBe(olive);
      expect(followed.field, scheme).toMatch(/^rgb/);
      expect(followed.field, scheme).not.toBe(olive);
      expect(followed.field, scheme).not.toBe(fieldInACardWith({}, scheme).field);
      const given = fieldInACardWith({ [scheme]: { panel: olive, input: olive } }, scheme);
      expect(given, scheme).toMatchObject({ card: olive, field: olive });
      expect(given.line, scheme).toMatch(/^see-through/);
    }
  },
);

test(
  "a Checkbox in a Fieldset has a thin line around it when the theme gives the input the colour of the panel",
  tag,
  () => {
    for (const scheme of ["light", "dark"] as const) {
      const shadowWith = (surfaces: unknown) => {
        const { host, dispose } = mounted(() => ({ surfaces }), scheme);
        const checkbox = host.querySelector("[data-holder=fieldset] input");
        const shadow = checkbox && getComputedStyle(checkbox).boxShadow;
        dispose();
        return shadow;
      };
      expect(shadowWith({}), scheme).toBe("none");
      expect(shadowWith({ [scheme]: { panel: olive, input: olive } }), scheme).toMatch(
        /\) 0px 0px 0px 1px$/,
      );
    }
  },
);
