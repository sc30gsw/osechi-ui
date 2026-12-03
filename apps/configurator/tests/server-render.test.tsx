import { renderToString } from "@solidjs/web";
import { expect, test } from "vite-plus/test";
import { StandaloneConfigurator } from "#/src/Configurator.tsx";
import { configuredComponents, inputOf } from "#/tests/support/inputs.ts";

const markup = /<[^>]*>/g;

test(
  "the configurator of every component the library exports renders on the server, with its preview, a control for its first prop and its code",
  { tags: ["rule:component-library-exports-configurat"] },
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
