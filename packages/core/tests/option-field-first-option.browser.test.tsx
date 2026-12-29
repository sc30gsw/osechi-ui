import { createMemo, createSignal, Loading } from "solid-js";
import { expect, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import type * as Library from "#/src/index.ts";
import { atRest } from "#/tests/moments.ts";
import { optionFieldPage } from "#/tests/option-field-page.tsx";

const { Autocomplete, Select } = (await import("#/dist/index.js")) as typeof Library;

test.each(["Select", "Autocomplete"] as const)(
  "the option that the keys select in %s stays selected when a load that the typing started ends",
  async (name) => {
    const Field = { Select: Select.withProps({ searchable: true }), Autocomplete }[name];
    let land = () => {};
    const page = optionFieldPage(() => {
      const [sought, setSought] = createSignal("");
      const answer = createMemo(() => {
        const text = sought();
        if (text === "") return "none";
        return new Promise<string>((resolve) => (land = () => resolve(text)));
      });
      return (
        <>
          <Field
            selectFirstOptionOnChange
            data={["Apricot", "Cherry"]}
            onInput={(event: InputEvent & { currentTarget: HTMLInputElement }) => {
              setSought(event.currentTarget.value);
            }}
          />
          <Loading fallback="...">
            <output>{answer()}</output>
          </Loading>
        </>
      );
    });
    await userEvent.type(page.field(), "c");
    await atRest();
    expect(page.selected()).toBe("Apricot");
    await userEvent.keyboard("{ArrowDown}");
    await atRest();
    expect(page.selected()).toBe("Cherry");
    land();
    await expect.poll(() => page.host.querySelector("output")?.textContent).toBe("c");
    await atRest();
    expect(page.selected()).toBe("Cherry");
  },
);
