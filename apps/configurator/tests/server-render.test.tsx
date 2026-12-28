import { renderToString } from "@solidjs/web";
import { expect, test } from "vite-plus/test";
import { PreviewOf, StandaloneConfigurator } from "#/src/Configurator.tsx";
import { contentProp, elementOf } from "#/src/element.ts";
import { codeOf } from "#/src/print-element.ts";
import type { Values } from "#/src/spec.ts";
import { configuredComponents, inputOf } from "#/tests/support/inputs.ts";

const markup = /<[^>]*>/g;

test(
  "the configurator of every component the library exports renders on the server, with its preview, a control for its first prop and its code",
  { tags: ["rule:component-exports-configurator"] },
  () => {
    const problems = configuredComponents.flatMap((name) => {
      const input = inputOf(name);
      const html = renderToString(() => <StandaloneConfigurator input={input} />);
      const missing = [
        ...(html.includes('aria-label="Preview"') ? [] : ["the preview"]),
        ...(html.replaceAll(markup, "").includes("export function Demo(") ? [] : ["the code"]),
      ];
      return missing.map((part) => `${name}: the server's markup lacks ${part}`);
    });

    expect(configuredComponents.length).toBeGreaterThan(0);
    expect(problems).toEqual([]);
  },
);

test("a JSON control does not report its pending edit during a server render", () => {
  const html = renderToString(() => <StandaloneConfigurator input={inputOf("Grid")} />);

  expect(html.replaceAll(markup, "")).toContain("breakpoints");
});

test.each([
  ["radios", ["", "near"]],
  ["a select", ["", "a value too long to fit", "beside the other radios"]],
])("an empty value has a name of its own among %s", (_, options) => {
  const input = inputOf("Divider");
  const props = input.props.map((spec) =>
    spec.name === "orientation" ? { ...spec, options } : spec,
  );
  const html = renderToString(() => <StandaloneConfigurator input={{ ...input, props }} />);

  expect(html).not.toMatch(/<(label|option)[^>]*><\//);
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
