import { type JSX, render } from "@solidjs/web";
import { createMemo, createSignal, flush, For, Loading, Show } from "solid-js";
import { afterEach, beforeAll, expect, onTestFinished, test, vi } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import type * as Library from "#/src/index.ts";
import { schemes, statuses, visualReference } from "#/spec/look/reference.ts";
import { createForm } from "../../form/src/index.ts";

const { NativeSelect, OsechiProvider } = (await import("#/dist/index.js")) as typeof Library;

beforeAll(async () => {
  const stylesheet = document.createElement("link");
  stylesheet.rel = "stylesheet";
  stylesheet.href = new URL("../dist/styles.css", import.meta.url).href;
  const loaded = new Promise((resolve, reject) => {
    stylesheet.addEventListener("load", resolve);
    stylesheet.addEventListener("error", reject);
  });
  document.head.append(stylesheet);
  await loaded;
});

const cleanups: (() => void)[] = [];

afterEach(() => {
  for (const cleanup of cleanups.splice(0)) cleanup();
});

function mounted(view: () => JSX.Element) {
  const host = document.body.appendChild(document.createElement("div"));
  const dispose = render(view, host);
  cleanups.push(() => {
    dispose();
    host.remove();
  });
  flush();
  return { host, select: host.querySelector("select") as HTMLSelectElement };
}

const cities = ["Tokyo", "Osaka", "Kyoto"];

test("a NativeSelect takes the props of a form's field: its value both ways, its validation on blur and its error", async () => {
  const made: { form?: ReturnType<typeof cityForm> } = {};
  const cityForm = () =>
    createForm({
      initialValues: { city: "Osaka" },
      validateInputOnBlur: true,
      validate: { city: (value: string) => (value === "Kyoto" ? "Closed" : null) },
    });
  const { host, select } = mounted(() => {
    const form = (made.form = cityForm());
    return <NativeSelect data={cities} {...form.getInputProps("city")} />;
  });
  await expect.poll(() => select.value).toBe("Osaka");

  await userEvent.selectOptions(select, "Kyoto");
  expect(made.form?.getValues().city, "the chosen value").toBe("Kyoto");
  expect(select.value, "it stays chosen").toBe("Kyoto");

  select.focus();
  select.blur();
  await expect.poll(() => select.getAttribute("aria-invalid")).toBe("true");
  expect(host.textContent, "the message").toContain("Closed");

  made.form?.setFieldValue("city", "Tokyo");
  flush();
  await expect.poll(() => select.value).toBe("Tokyo");
});

test("a held value shows again once options an app renders in a list have it", async () => {
  const [options, setOptions] = createSignal<readonly string[]>([]);
  const { select } = mounted(() => (
    <NativeSelect value="Osaka">
      <For each={options()}>{(option) => <option value={option}>{option}</option>}</For>
    </NativeSelect>
  ));
  setOptions(cities);
  flush();
  await expect.poll(() => select.value).toBe("Osaka");
  setOptions(["Kyoto", "Osaka"]);
  flush();
  await expect.poll(() => select.value).toBe("Osaka");
});

const settled = () => new Promise((resolve) => setTimeout(resolve));

function choose(select: HTMLSelectElement, value: string) {
  select.value = value;
  select.dispatchEvent(new Event("change", { bubbles: true }));
}

test("a held value stays shown when the options of an optgroup are made again", async () => {
  const [options, setOptions] = createSignal(cities.map((city) => ({ city })));
  const { select } = mounted(() => (
    <NativeSelect value="Osaka">
      <optgroup label="Japan">
        <For each={options()}>{({ city }) => <option value={city}>{city}</option>}</For>
      </optgroup>
    </NativeSelect>
  ));
  await settled();
  expect(select.value, "at first").toBe("Osaka");
  setOptions(cities.map((city) => ({ city })));
  flush();
  await settled();
  expect(select.value, "made again").toBe("Osaka");
});

test("a value that no option has shows the first option, and its own once an option gets it as value or as text", async () => {
  const [value, setValue] = createSignal("Osaka");
  const [last, setLast] = createSignal("Kobe");
  const [text, setText] = createSignal("Kobe");
  const { select } = mounted(() => (
    <NativeSelect value={value()}>
      <optgroup label="Japan">
        <option>Tokyo</option>
        <option value={last()}>The last one</option>
        <option>{text()}</option>
      </optgroup>
    </NativeSelect>
  ));
  await settled();
  expect(select.selectedIndex, "no option has it").toBe(0);
  setLast("Osaka");
  flush();
  await settled();
  expect(select.selectedIndex, "as value").toBe(1);
  setLast("Kobe");
  setText("Osaka");
  flush();
  await settled();
  expect(select.selectedIndex, "as text").toBe(2);
  setValue("Himeji");
  flush();
  await settled();
  expect(select.selectedIndex, "another that no option has").toBe(0);
});

test("a value that no option has shows the first option to be enabled when all were disabled", async () => {
  const [closed, setClosed] = createSignal(true);
  const { select } = mounted(() => (
    <NativeSelect
      data={cities.map((city) => ({
        value: city,
        label: city,
        disabled: closed() || city === "Tokyo",
      }))}
      value="Nara"
    />
  ));
  await settled();
  setClosed(false);
  flush();
  await settled();
  expect(select.value).toBe("Osaka");
});

test.for([undefined, null])(
  "a value that goes from an option's to %s leaves that option chosen, and the select is then the user's",
  async (none) => {
    const [value, setValue] = createSignal<string | null | undefined>("Osaka");
    const { select } = mounted(() => (
      <NativeSelect data={cities} value={value() as string | undefined} />
    ));
    setValue(none);
    flush();
    await settled();
    expect(select.value, "dropped").toBe("Osaka");
    choose(select, "Kyoto");
    await settled();
    expect(select.value, "the user's choice").toBe("Kyoto");
    setValue("Tokyo");
    flush();
    await settled();
    expect(select.value, "given again").toBe("Tokyo");
  },
);

test("a value of null at the start leaves the defaultValue to choose", () => {
  const [none] = createSignal<string | null>(null);
  const { select } = mounted(() => (
    <NativeSelect data={cities} value={none() as string} defaultValue="Osaka" />
  ));
  expect(select.value).toBe("Osaka");
});

test("a reset brings back the first option of the defaultValue, and an option the app marks as selected wins over it", () => {
  const { host } = mounted(() => (
    <form>
      <NativeSelect defaultValue="Osaka">
        <option>Tokyo</option>
        <option value="Osaka">Umeda</option>
        <option value="Osaka">Namba</option>
      </NativeSelect>
      <NativeSelect defaultValue="Osaka">
        <option>Tokyo</option>
        <option ref={(option) => option.setAttribute("selected", "")}>Kyoto</option>
        <option>Osaka</option>
      </NativeSelect>
    </form>
  ));
  host.querySelector("form")?.reset();
  expect(
    [...host.querySelectorAll("select")].map((select) => select.selectedOptions[0].text),
  ).toEqual(["Umeda", "Kyoto"]);
});

test("a form's own onChange hears the option the user chose with a key, and the select shows it once the app takes it", async () => {
  const [city, setCity] = createSignal("Tokyo");
  const heard: string[] = [];
  const { select } = mounted(() => (
    <form
      onChange={(event) => {
        const { value } = event.target as HTMLSelectElement;
        heard.push(value);
        setCity(value);
      }}
    >
      <NativeSelect data={cities} value={city()} />
    </form>
  ));
  await settled();
  select.focus();
  await userEvent.keyboard("{ArrowDown}");
  await settled();
  expect(heard).toEqual(["Osaka"]);
  expect(select.value).toBe("Osaka");
});

test("a choice or a change that takes the select off the page reads the value of its app no more", async () => {
  const errors = vi.fn((event: ErrorEvent) => event.preventDefault());
  window.addEventListener("error", errors);
  onTestFinished(() => window.removeEventListener("error", errors));
  const [user, setUser] = createSignal<{ city: string } | undefined>({ city: "Osaka" });
  const { host, select } = mounted(() => (
    <Show when={user()}>
      {(held) => (
        <NativeSelect data={cities} value={held().city} onChange={() => setUser(undefined)} />
      )}
    </Show>
  ));
  choose(select, "Kyoto");
  await settled();
  expect(host.querySelector("select"), "it left").toBeNull();

  setUser({ city: "Kyoto" });
  flush();
  setUser({ city: "Tokyo" });
  flush();
  setUser(undefined);
  flush();
  await settled();
  expect(errors).not.toHaveBeenCalled();
});

type Shipping = { readonly city: string | undefined };

function whileItsUpdateLoads(taken: (city: string) => Shipping | undefined | "refused") {
  const [shipping, setShipping] = createSignal<Shipping | undefined>({ city: "Tokyo" });
  const [label, setLabel] = createSignal("Osaka");
  let load = Promise.withResolvers<void>();
  const { host, select } = mounted(() => {
    const fee = createMemo(() => {
      const to = shipping()?.city ?? "nowhere";
      return load.promise.then(() => `Shipping to ${to}`);
    });
    return (
      <>
        <Show when={shipping()}>
          {(held) => (
            <NativeSelect
              value={held().city}
              onChange={(event) => {
                const next = taken(event.currentTarget.value);
                if (next !== "refused") setShipping(next);
              }}
            >
              <option>Tokyo</option>
              <option value="Osaka">{label()}</option>
              <option>Kyoto</option>
            </NativeSelect>
          )}
        </Show>
        <Loading fallback="Loading">
          <p>{fee()}</p>
        </Loading>
      </>
    );
  });
  const land = async (text: string) => {
    load.resolve();
    await expect.poll(() => host.querySelector("p")?.textContent).toBe(text);
  };
  return {
    host,
    select,
    setLabel,
    setShipping,
    land,
    started: async () => {
      await land("Shipping to Tokyo");
      load = Promise.withResolvers();
    },
  };
}

test("a choice the app takes stays while the app's update loads, also after a refused one, a change of the options and another choice", async () => {
  const page = whileItsUpdateLoads((city) => (city === "Tokyo" ? "refused" : { city }));
  const { host, select } = page;
  await page.started();
  select.focus();
  await userEvent.keyboard("{ArrowDown}");
  await settled();
  expect(host.querySelector("p")?.textContent, "it loads").toBe("Shipping to Tokyo");
  expect(select.value, "taken").toBe("Osaka");
  choose(select, "Tokyo");
  await settled();
  expect(select.value, "refused").toBe("Osaka");
  page.setLabel("Osaka City");
  flush();
  await settled();
  expect(select.options[1].text, "the options changed").toBe("Osaka City");
  expect(select.value, "after the options changed").toBe("Osaka");
  choose(select, "Kyoto");
  await settled();
  expect(select.value, "another").toBe("Kyoto");
  await page.land("Shipping to Kyoto");
  expect(select.value, "loaded").toBe("Kyoto");
});

test("a value the app drops while its update loads leaves the last choice", async () => {
  const page = whileItsUpdateLoads((city) => ({ city }));
  await page.started();
  choose(page.select, "Osaka");
  await settled();
  page.setShipping({ city: undefined });
  flush();
  choose(page.select, "Kyoto");
  page.setShipping({ city: undefined });
  await settled();
  expect(page.select.value, "it loads").toBe("Kyoto");
  await page.land("Shipping to nowhere");
  expect(page.select.value, "loaded").toBe("Kyoto");
});

test("a choice that takes the select off the page once the app's update has loaded raises no error", async () => {
  const errors = vi.fn((event: ErrorEvent) => event.preventDefault());
  window.addEventListener("error", errors);
  onTestFinished(() => window.removeEventListener("error", errors));
  const page = whileItsUpdateLoads(() => undefined);
  await page.started();
  choose(page.select, "Osaka");
  await settled();
  expect(page.select.isConnected, "it loads").toBe(true);
  expect(page.select.value, "it loads").toBe("Osaka");
  await page.land("Shipping to nowhere");
  expect(page.select.isConnected, "loaded").toBe(false);
  expect(errors).not.toHaveBeenCalled();
});

type Stay = { readonly city: string | string[]; readonly list: readonly string[] };

async function whileANewOptionLoads(first: Stay, taken: (city: string) => Stay | "refused") {
  const [stay, setStay] = createSignal(first);
  const [closed, setClosed] = createSignal("Tokyo");
  let load = Promise.withResolvers<void>();
  const { host, select } = mounted(() => {
    const price = createMemo(() => {
      const { city } = stay();
      return load.promise.then(() => `A stay in ${String(city)}`);
    });
    return (
      <>
        <NativeSelect
          multiple={typeof first.city === "object"}
          value={stay().city as string}
          onChange={(event) => {
            const next = taken(event.currentTarget.value);
            if (next !== "refused") setStay(next);
          }}
        >
          <option value="Tokyo">{closed()}</option>
          <For each={stay().list}>{(city) => <option>{city}</option>}</For>
        </NativeSelect>
        <Loading fallback="Loading">
          <p>{price()}</p>
        </Loading>
      </>
    );
  });
  const land = async (text: string) => {
    load.resolve();
    await expect.poll(() => host.querySelector("p")?.textContent).toBe(text);
  };
  await land(`A stay in ${String(first.city)}`);
  load = Promise.withResolvers();
  return {
    select,
    land,
    chosen: () => [...select.selectedOptions].map(({ value }) => value),
    write: (next: Stay) => {
      setStay(next);
      flush();
    },
    changeAText: async () => {
      setClosed("Tokyo (closed)");
      flush();
      await settled();
      expect(select.options[0].text, "the text changed").toBe("Tokyo (closed)");
    },
  };
}

test("while the option of the app's new value loads, the select shows the value the page still holds, after a text change and a refused choice", async () => {
  const page = await whileANewOptionLoads(
    { city: "Kyoto", list: ["Osaka", "Kyoto"] },
    () => "refused",
  );
  page.write({ city: "Nara", list: ["Osaka", "Kyoto", "Nara"] });
  await page.changeAText();
  expect(page.chosen(), "after a text change").toEqual(["Kyoto"]);
  choose(page.select, "Osaka");
  await settled();
  expect(page.chosen(), "after a refused choice").toEqual(["Kyoto"]);
  await page.land("A stay in Nara");
  expect(page.chosen(), "loaded").toEqual(["Nara"]);
});

test("a choice the app answers with an option that still loads shows the value the page still holds until then", async () => {
  const page = await whileANewOptionLoads({ city: "Kyoto", list: ["Osaka", "Kyoto"] }, () => ({
    city: "Nara",
    list: ["Osaka", "Kyoto", "Nara"],
  }));
  choose(page.select, "Osaka");
  await settled();
  expect(page.chosen(), "it loads").toEqual(["Kyoto"]);
  await page.land("A stay in Nara");
  expect(page.chosen(), "loaded").toEqual(["Nara"]);
});

test("with multiple, new values show while they load when an option has one of them or there are none, and otherwise the ones the page still holds", async () => {
  const list = ["Osaka", "Kyoto"];
  const page = await whileANewOptionLoads({ city: ["Kyoto"], list }, () => "refused");
  page.write({ city: ["Nara"], list: [...list, "Nara"] });
  await page.changeAText();
  expect(page.chosen(), "no option has one").toEqual(["Kyoto"]);
  page.write({ city: ["Osaka", "Nara"], list: [...list, "Nara"] });
  choose(page.select, "Tokyo");
  await settled();
  expect(page.chosen(), "an option has one").toEqual(["Osaka"]);
  page.write({ city: [], list });
  choose(page.select, "Tokyo");
  await settled();
  expect(page.chosen(), "there are none").toEqual([]);
  await page.land("A stay in ");
  expect(page.chosen(), "loaded").toEqual([]);
});

test("a refused choice is undone while the value waits for its first load", async () => {
  const [remote, setRemote] = createSignal(false);
  const { select } = mounted(() => {
    const saved = createMemo(() => new Promise<string>(() => {}));
    return (
      <Loading fallback="Loading">
        <NativeSelect data={cities} value={remote() ? saved() : "Kyoto"} />
      </Loading>
    );
  });
  await settled();
  setRemote(true);
  flush();
  choose(select, "Osaka");
  await settled();
  expect(select.value).toBe("Kyoto");
});

test("a defaultValue that arrives later is chosen, with no diagnostic", async () => {
  const warned = [vi.spyOn(console, "warn"), vi.spyOn(console, "error")];
  onTestFinished(() => {
    for (const spy of warned) spy.mockRestore();
  });
  const saved = Promise.withResolvers<string>();
  const { host } = mounted(() => {
    const city = createMemo(() => saved.promise);
    return (
      <Loading fallback="Loading">
        <NativeSelect data={cities} defaultValue={city()} />
      </Loading>
    );
  });
  saved.resolve("Kyoto");
  await expect.poll(() => host.querySelector("select")?.value).toBe("Kyoto");
  for (const spy of warned) expect(spy.mock.calls).toEqual([]);
});

function pixelOf(colour: string) {
  const context = new OffscreenCanvas(1, 1).getContext("2d") as OffscreenCanvasRenderingContext2D;
  context.fillStyle = colour;
  context.fillRect(0, 0, 1, 1);
  return [...context.getImageData(0, 0, 1, 1).data];
}

test.for(schemes)(
  "in the %s scheme the chevron is 16px in the visual reference's muted colour, and fades with a disabled select",
  (scheme) => {
    const { host } = mounted(() => (
      <OsechiProvider defaultColorScheme={scheme}>
        <NativeSelect data={cities} error="Wrong" />
        <NativeSelect data={cities} disabled />
      </OsechiProvider>
    ));
    const looks = [...host.querySelectorAll('[data-position="right"] > svg')].map((chevron) => {
      const { height, opacity, stroke, width } = getComputedStyle(chevron);
      return { colour: pixelOf(stroke), height, opacity, width };
    });
    const look = { colour: pixelOf(visualReference[scheme].muted), height: "16px", width: "16px" };
    expect(looks).toEqual([
      { ...look, opacity: "1" },
      { ...look, opacity: statuses.disabledOpacity },
    ]);
  },
);

test("a NativeSelect shows a pointer, and the cursor of a control that takes no press while it or its fieldset is disabled", () => {
  const { host } = mounted(() => (
    <>
      <NativeSelect data={cities} />
      <NativeSelect data={cities} disabled />
      <fieldset disabled>
        <NativeSelect data={cities} />
      </fieldset>
    </>
  ));

  expect(
    [...host.querySelectorAll("select")].map((select) => getComputedStyle(select).cursor),
  ).toEqual(["pointer", "not-allowed", "not-allowed"]);
});

test("an item of a group of data keeps its option when the items around it change", () => {
  const [items, setItems] = createSignal(["Osaka", "Kyoto"]);
  const { select } = mounted(() => <NativeSelect data={[{ group: "Kansai", items: items() }]} />);
  const [, kyoto] = select.options;

  setItems(["Kyoto", "Nara"]);
  flush();

  expect([...select.options].map(({ text }) => text)).toEqual(["Kyoto", "Nara"]);
  expect(select.options[0]).toBe(kyoto);
});
