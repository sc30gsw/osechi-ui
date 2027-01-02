import { type ComponentProps, render } from "@solidjs/web";
import { createMemo, createSignal, flush, Loading } from "solid-js";
import { afterEach, beforeEach, expect, test } from "vite-plus/test";
import { loadedOrFailed } from "#/spec/fixtures.ts";
import type * as Library from "#/src/index.ts";
import {
  openSolidDiagnosticsGate,
  type SolidDiagnosticsGate,
} from "../../../tests/support/solid-diagnostics.ts";

const { Avatar } = (await import("#/dist/index.js")) as typeof Library;

const photo = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40"><rect width="40" height="40" fill="teal"/></svg>')}`;
const broken = "data:image/png;base64,broken";

function mounted(view: () => unknown) {
  const host = document.createElement("div");
  document.body.append(host);
  const dispose = render(view as () => never, host);
  flush();
  return {
    host,
    shown: () => host.querySelector("img")?.getAttribute("src") ?? host.textContent,
    [Symbol.dispose]() {
      dispose();
      host.remove();
    },
  };
}

function reloaded<T>(first: T) {
  const waiting: ((value: T) => void)[] = [];
  const [asked, ask] = createSignal(0);
  const given = createMemo(async () =>
    asked() === 0 ? first : new Promise<T>((resolve) => waiting.push(resolve)),
  );
  return {
    given,
    ask: () => {
      ask((times) => times + 1);
      flush();
    },
    answer: (value: T) => waiting.shift()?.(value),
  };
}

let gate: SolidDiagnosticsGate;

beforeEach(() => {
  gate = openSolidDiagnosticsGate({ exclusive: true });
});

afterEach(() => {
  expect(gate.finishDescribed()).toEqual([]);
});

function failsLoading(host: HTMLElement) {
  const image = host.querySelector("img");
  if (image === null) throw new Error("The page holds no image.");
  const thrown: unknown[] = [];
  const catches = (event: ErrorEvent) => {
    event.preventDefault();
    thrown.push(event.error);
  };
  window.addEventListener("error", catches);
  image.dispatchEvent(new Event("error"));
  flush();
  window.removeEventListener("error", catches);
  return thrown;
}

test("a picture that fails while its next address is still loading throws nothing, and the next one is shown when it comes", async () => {
  let address: ReturnType<typeof reloaded<string>> | undefined;
  using page = mounted(() => {
    address = reloaded(photo);
    const { given } = address;
    return (
      <Loading fallback="wait">
        <Avatar name="Ada Lovelace" src={given()} />
      </Loading>
    );
  });
  await expect.poll(page.shown).toBe(photo);
  address?.ask();
  expect(failsLoading(page.host)).toEqual([]);
  address?.answer(`${photo}#next`);
  await expect.poll(page.shown).toBe(`${photo}#next`);
});

test("a picture that fails while imageProps is still loading gives way to the initials and throws nothing", async () => {
  let images: ReturnType<typeof reloaded<ComponentProps<"img">>> | undefined;
  using page = mounted(() => {
    images = reloaded<ComponentProps<"img">>({});
    const { given } = images;
    return (
      <Loading fallback="wait">
        <Avatar name="Ada Lovelace" src={photo} imageProps={given()} />
      </Loading>
    );
  });
  await expect.poll(page.shown).toBe(photo);
  images?.ask();
  expect(failsLoading(page.host)).toEqual([]);
  await expect.poll(page.shown).toBe("AL");
});

test("a picture that is gone and fails late leaves the one shown after it, and tells onError nothing", () => {
  const [src, setSrc] = createSignal<string | undefined>("data:image/png;base64,slow");
  let failures = 0;
  using page = mounted(() => (
    <Avatar name="Ada Lovelace" src={src()} imageProps={{ onError: () => (failures += 1) }} />
  ));
  const gone = page.host.querySelector("img");
  setSrc(undefined);
  flush();
  setSrc(photo);
  flush();
  gone?.dispatchEvent(new Event("error"));
  flush();
  expect(page.shown()).toBe(photo);
  expect(failures).toBe(0);
});

test("an address given again as a new object after it failed keeps the initials", async () => {
  const [given, setGiven] = createSignal({ address: broken });
  let failures = 0;
  using page = mounted(() => (
    <Avatar
      name="Ada Lovelace"
      src={given().address}
      imageProps={{ onError: () => (failures += 1) }}
    />
  ));
  await loadedOrFailed(page.host.querySelector("img"));
  await expect.poll(page.shown).toBe("AL");
  setGiven({ address: broken });
  flush();
  expect(page.shown()).toBe("AL");
  expect(failures).toBe(1);
});

test("an address that onError changes is shown in place of the initials", async () => {
  const [src, setSrc] = createSignal(broken);
  using page = mounted(() => (
    <Avatar name="Ada Lovelace" src={src()} imageProps={{ onError: () => setSrc(photo) }} />
  ));
  await loadedOrFailed(page.host.querySelector("img"));
  await expect.poll(page.shown).toBe(photo);
});

test("a change of another prop keeps the elements given as children and the picture's img", () => {
  const [name, setName] = createSignal("Ada");
  using page = mounted(() => (
    <>
      <Avatar name={name()} alt={name()}>
        <b>+3</b>
      </Avatar>
      <Avatar name={name()} alt={name()} src={photo} />
    </>
  ));
  const held = () => [page.host.querySelector("b"), page.host.querySelector("img")];
  const before = held();
  setName("Grace");
  flush();
  const [content, picture] = held();
  expect(content).toBe(before[0]);
  expect(picture).toBe(before[1]);
  expect(picture?.getAttribute("alt")).toBe("Grace");
});
