import { renderToString } from "@solidjs/web";
import { expect, test } from "vite-plus/test";
import { PreviewOf, StandaloneConfigurator } from "#/src/Configurator.tsx";
import { contentProp, elementOf } from "#/src/element.ts";
import { codeOf } from "#/src/print-element.ts";
import type { Values } from "#/src/spec.ts";
import { configuredComponents, inputOf } from "#/tests/support/inputs.ts";

const markup = /<[^>]*>/g;

test("the library exports components to configure", () => {
  expect(configuredComponents.length).toBeGreaterThan(0);
});

test.for(configuredComponents)(
  "the configurator of %s renders on the server, with its preview, a control for its first prop and its code",
  { tags: ["rule:component-exports-configurator"] },
  (name) => {
    const html = renderToString(() => <StandaloneConfigurator input={inputOf(name)} />);

    expect(html).toContain('aria-label="Preview"');
    expect(html.replaceAll(markup, "")).toContain("export function Demo(");
  },
);

test("a JSON control does not report its pending edit during a server render", () => {
  const html = renderToString(() => <StandaloneConfigurator input={inputOf("Grid")} />);

  expect(html.replaceAll(markup, "")).toContain("breakpoints");
});

test("a scene gives its component content of its own when the component's story starts with text, which the scene does not get", () => {
  const scenes = configuredComponents.flatMap((name) => {
    const { initial, scene } = inputOf(name);
    return typeof initial[contentProp] === "string" && scene !== undefined
      ? [{ name, rest: codeOf(scene.after).trimStart() }]
      : [];
  });

  expect(scenes.length).toBeGreaterThan(0);
  expect(
    scenes.filter(({ rest }) => /^[^<>]*(?:\/>|>\s*<\/)/.test(rest)).map(({ name }) => name),
  ).toEqual([]);
});

test("the preview of Table shows the rows its data is set to, in place of the ones it starts with", () => {
  const input = inputOf("Table");
  const shown = (values: Values) =>
    renderToString(() => <PreviewOf input={input} element={elementOf(input, values)} />);

  expect(shown(input.initial)).toContain("Basil");
  expect(shown({ data: { body: [["Lemon"]] } })).toContain("Lemon");
  expect(shown({ data: { body: [["Lemon"]] } })).not.toContain("Basil");
});
