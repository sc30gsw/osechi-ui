import { type JSX, render } from "@solidjs/web";
import { createSignal, flush, For } from "solid-js";
import { afterEach, beforeAll, expect, test } from "vite-plus/test";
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
