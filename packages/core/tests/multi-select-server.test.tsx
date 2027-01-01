import { renderToStream, renderToString } from "@solidjs/web";
import { createMemo, Loading } from "solid-js";
import { expect, test } from "vite-plus/test";
import { createMultiSelect, MultiSelect } from "#/dist/index.js";

const cities = [
  { value: "tyo", label: "Tokyo" },
  { value: "osa", label: "Osaka" },
];

const sentIn = (html: string) => /<input[^>]*type="hidden"[^>]*value="([^"]*)"/.exec(html)?.[1];
const removable = (html: string) =>
  [...html.matchAll(/aria-label="Remove ([^"]*)"/g)].map(([, label]) => label);

test("the server renders a pill for each value and the values in the hidden input", () => {
  const html = renderToString(() => (
    <MultiSelect name="cities" label="Cities" defaultValue={["osa", "tyo"]} data={cities} />
  ));
  expect([removable(html), sentIn(html)]).toEqual([["Osaka", "Tokyo"], "osa,tyo"]);
});

test("the server renders the values of a store", () => {
  const html = renderToString(() => {
    const store = createMultiSelect({ defaultValue: ["osa"] });
    return <MultiSelect store={store} data={cities} />;
  });
  expect([removable(html), sentIn(html)]).toEqual([["Osaka"], "osa"]);
});

test("the server renders the labels of values whose options load later", async () => {
  const Page = () => {
    const data = createMemo(async () => {
      await new Promise((resolve) => setTimeout(resolve));
      return cities;
    });
    return (
      <Loading fallback="wait">
        <MultiSelect data={data()} defaultValue={["osa"]} />
      </Loading>
    );
  };
  const html = await renderToStream(() => <Page />);
  expect([removable(html), sentIn(html)]).toEqual([["Osaka"], "osa"]);
});
