import { renderToStream, renderToString } from "@solidjs/web";
import { createMemo, Loading } from "solid-js";
import { expect, test } from "vite-plus/test";
import { createSelect, Select } from "#/dist/index.js";

const cities = [
  { value: "tyo", label: "Tokyo" },
  { value: "osa", label: "Osaka" },
];

const fieldOf = (html: string) => /<input[^>]*role="combobox"[^>]*>/.exec(html)?.[0] ?? "";
const valuesOf = (tag: string) => [...tag.matchAll(/ value="([^"]*)"/g)].map(([, value]) => value);

test("the server renders the label of the value once in the field, and the value in the hidden input", () => {
  const html = renderToString(() => (
    <Select name="city" label="City" defaultValue="osa" data={cities} />
  ));
  expect(valuesOf(fieldOf(html))).toEqual(["Osaka"]);
  expect(html).toMatch(/<input[^>]*type="hidden"[^>]*value="osa"/);
  expect(fieldOf(html)).toContain('aria-expanded="false"');
});

test("the server renders the label of a value the app holds, and of one a store keeps", () => {
  expect(valuesOf(fieldOf(renderToString(() => <Select value="tyo" data={cities} />)))).toEqual([
    "Tokyo",
  ]);
  const html = renderToString(() => {
    const store = createSelect({ defaultValue: "osa" });
    return <Select store={store} data={cities} />;
  });
  expect(valuesOf(fieldOf(html))).toEqual(["Osaka"]);
});

test("the server refuses two options with one value", () => {
  expect(() => renderToString(() => <Select data={["Tokyo", "Tokyo"]} />)).toThrow(
    'the value "Tokyo"',
  );
});

test.each([
  ["of its own", () => undefined],
  ["of a store", () => createSelect({ defaultValue: "osa" })],
])(
  "the server renders the label of a value %s whose options load later",
  async (_name, storeOf) => {
    const Page = () => {
      const data = createMemo(async () => {
        await new Promise((resolve) => setTimeout(resolve));
        return cities;
      });
      const store = storeOf();
      return (
        <Loading fallback="wait">
          <Select searchable data={data()} defaultValue="osa" store={store} />
        </Loading>
      );
    };
    const html = await renderToStream(() => <Page />);
    expect(valuesOf(fieldOf(html))).toEqual(["Osaka"]);
  },
);
