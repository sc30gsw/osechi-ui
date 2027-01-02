import { type JSX, render } from "@solidjs/web";
import { createMemo, createSignal, flush, Loading } from "solid-js";
import { afterEach, beforeAll, expect, test, vi } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import type * as Library from "#/src/index.ts";
import { linkLibraryStylesheets } from "../../../tests/support/built-libraries.ts";
import { createForm } from "../../form/src/index.ts";

const { FileInput } = (await import("#/dist/index.js")) as typeof Library;

beforeAll(linkLibraryStylesheets);

const cleanups: (() => void)[] = [];

afterEach(() => {
  for (const cleanup of cleanups.splice(0)) cleanup();
});

const tea = new File(["a"], "tea.png", { type: "image/png" });
const rice = new File(["b"], "rice.png", { type: "image/png" });

function mounted(view: () => JSX.Element) {
  const host = document.body.appendChild(document.createElement("div"));
  const dispose = render(view, host);
  cleanups.push(() => {
    dispose();
    host.remove();
  });
  flush();
  const one = <Found extends Element | null>(selector: string) =>
    host.querySelector(selector) as Found;
  const form = () => one<HTMLFormElement>("form");
  return {
    form,
    clip: () => one<SVGElement | null>("[data-file-input-icon]"),
    section: () => one<HTMLElement>('[data-position="right"]').getBoundingClientRect().width,
    shown: () => one(".osechi-FileInput-input")?.textContent,
    pick: (files: File | File[]) => userEvent.upload(one('input[type="file"]'), files),
    sent: () =>
      new FormData(form())
        .getAll("photo")
        .flatMap((each) => (each instanceof File && each.name !== "" ? [each.name] : [])),
  };
}

test("a form sends the files the field shows: the first ones, the ones picked, and none after a clear", async () => {
  const { shown, sent, pick } = mounted(() => (
    <form>
      <FileInput label="Photo" name="photo" multiple clearable defaultValue={[tea]} />
    </form>
  ));
  expect([shown(), sent()]).toEqual(["tea.png", ["tea.png"]]);
  await pick([rice, tea]);
  await expect.poll(shown).toBe("rice.png, tea.png");
  expect(sent()).toEqual(["rice.png", "tea.png"]);
  await userEvent.click(document.querySelector('[aria-label="Clear"]') as Element);
  await expect.poll(shown).toBe("");
  expect(sent()).toEqual([]);
});

test("the same file can be picked again after a clear, and after the app refused it", async () => {
  const picked: (string | undefined)[] = [];
  const [value, setValue] = createSignal<File | null>(null);
  const [takes, setTakes] = createSignal(false);
  const { shown, sent, pick } = mounted(() => (
    <form>
      <FileInput
        label="Photo"
        name="photo"
        value={value()}
        onChange={(next) => {
          picked.push(next?.name);
          if (takes()) setValue(next);
        }}
      />
    </form>
  ));
  await pick(tea);
  await expect.poll(() => picked).toEqual(["tea.png"]);
  await expect.poll(sent).toEqual([]);
  setTakes(true);
  await pick(tea);
  await expect.poll(shown).toBe("tea.png");
  expect([picked, sent()]).toEqual([["tea.png", "tea.png"], ["tea.png"]]);
});

test("a reset of the form keeps the files, which it still sends", async () => {
  const { form, shown, sent, pick } = mounted(() => (
    <form>
      <FileInput label="Photo" name="photo" />
    </form>
  ));
  await pick(tea);
  await expect.poll(shown).toBe("tea.png");
  form().reset();
  expect(sent()).toEqual([]);
  await expect.poll(sent).toEqual(["tea.png"]);
  expect(shown()).toBe("tea.png");
});

test("a pick while the app's value still loads shows once the app has taken it", async () => {
  const [asked, setAsked] = createSignal<File | null>(null);
  const saved = Promise.withResolvers<void>();
  const answer = async (file: File | null) => {
    if (file !== null) await saved.promise;
    return file;
  };
  const { shown, sent, pick } = mounted(() => {
    const value = createMemo(() => answer(asked()));
    return (
      <Loading fallback="Loading">
        <form>
          <FileInput
            label="Photo"
            name="photo"
            value={value()}
            onChange={(next) => setAsked(next)}
          />
        </form>
      </Loading>
    );
  });
  await expect.poll(shown).toBe("");
  await pick(tea);
  await expect.poll(sent).toEqual([]);
  saved.resolve();
  await expect.poll(shown).toBe("tea.png");
  await expect.poll(sent).toEqual(["tea.png"]);
});

test("a FileInput takes the props of a form's field, and the form holds its file", async () => {
  const submitted: (string | undefined)[] = [];
  const { form, shown, pick } = mounted(() => {
    const state = createForm<{ photo: File | null }>({ initialValues: { photo: null } });
    return (
      <form onSubmit={state.onSubmit((values) => submitted.push(values.photo?.name))}>
        <FileInput label="Photo" {...state.getInputProps("photo")} />
      </form>
    );
  });
  await pick(tea);
  await expect.poll(shown).toBe("tea.png");
  form().requestSubmit();
  await expect.poll(() => submitted).toEqual(["tea.png"]);
});

test("a prop of the clear button given as undefined keeps the button's own name", () => {
  const { shown } = mounted(() => (
    <FileInput
      label="Photo"
      clearable
      defaultValue={tea}
      clearButtonProps={{ "aria-label": undefined, variant: undefined }}
    />
  ));
  expect(shown()).toBe("tea.png");
  expect(document.querySelector('[aria-label="Clear"]')).not.toBeNull();
});

test("a disabled field sends no file, also when fileInputProps gives no disabled of its own", () => {
  const { sent } = mounted(() => (
    <form>
      <FileInput
        label="Photo"
        name="photo"
        disabled
        defaultValue={tea}
        fileInputProps={{ disabled: undefined }}
      />
    </form>
  ));
  expect(sent()).toEqual([]);
});

test("unstyled takes the library's look from the clear button too", () => {
  mounted(() => <FileInput label="Photo" unstyled clearable defaultValue={tea} />);
  const looks = document.querySelector('[aria-label="Clear"]')?.className.split(" ") ?? [];
  expect(looks.filter((name) => !/^(osechi|sx)-/.test(name))).toEqual([]);
});

test("a loader at the right takes the room of one section, and room for the clear button too while it is shown", () => {
  const widthOf = (props: Library.FileInputProps<false>) =>
    mounted(() => <FileInput label="Photo" clearable rightSection="R" {...props} />).section();
  const alone = widthOf({ loading: true });
  expect(widthOf({ loading: true, defaultValue: tea })).toBeGreaterThan(alone);
  expect(widthOf({ defaultValue: tea })).toBe(alone * 2);
});

test("the clip stands at the end, a loader at the right takes its place, disabled fades it, and unstyled drops its look", () => {
  const clipWith = (props: Library.FileInputProps<false>) =>
    mounted(() => <FileInput label="Photo" {...props} />).clip();
  expect(clipWith({})?.getAttribute("class")).toBeTruthy();
  const opacityOf = (clip: SVGElement | null) => clip && getComputedStyle(clip).opacity;
  expect(opacityOf(clipWith({}))).toBe("1");
  expect(opacityOf(clipWith({ disabled: true }))).toBe("0.5");
  expect(clipWith({ loading: true, loadingPosition: "right" })).toBeNull();
  expect(clipWith({ unstyled: true })?.getAttribute("class")).toBeNull();
});

test("a rightSection that clearSectionMode leaves out is never drawn", () => {
  const drawn = vi.fn(() => "R");
  const Section = () => <>{drawn()}</>;
  mounted(() => <FileInput label="Photo" clearSectionMode="clear" rightSection={<Section />} />);
  expect(drawn).not.toHaveBeenCalled();
});
