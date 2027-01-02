import { render } from "@solidjs/web";
import { action, createMemo, createOptimistic, createSignal, flush, Loading } from "solid-js";
import { afterEach, beforeEach, expect, test } from "vite-plus/test";
import { loadedOrFailed } from "#/spec/fixtures.ts";
import type * as Library from "#/src/index.ts";
import { reloadIfFailedBeforeHydration } from "#/src/reload-if-failed-before-hydration.ts";
import {
  openSolidDiagnosticsGate,
  type SolidDiagnosticsGate,
} from "../../../tests/support/solid-diagnostics.ts";

const { Image } = (await import("#/dist/index.js")) as typeof Library;

const drawn = (color: string) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="40" height="20"><rect width="40" height="20" fill="${color}"/></svg>`)}`;

const photo = drawn("teal");
const spare = drawn("gray");
const broken = "data:image/png;base64,broken";

function mounted(view: () => unknown) {
  const host = document.createElement("div");
  document.body.append(host);
  const dispose = render(view as () => never, host);
  flush();
  const image = host.querySelector("img");
  if (image === null) throw new Error("The page holds no image.");
  return {
    settled: () => loadedOrFailed(image),
    shown: () => ({
      src: image.getAttribute("src"),
      fallback: image.hasAttribute("data-fallback"),
    }),
    [Symbol.dispose]() {
      dispose();
      host.remove();
    },
  };
}

let gate: SolidDiagnosticsGate;

beforeEach(() => {
  gate = openSolidDiagnosticsGate({ exclusive: true });
});

afterEach(() => {
  expect(gate.finishDescribed()).toEqual([]);
});

test("a photo given again as a new object with the address that failed keeps the fallback and is not loaded again", async () => {
  const [given, setGiven] = createSignal({ address: broken });
  let failures = 0;
  using page = mounted(() => (
    <Image
      alt="A tea house"
      src={given().address}
      fallbackSrc={spare}
      onError={() => (failures += 1)}
    />
  ));
  await page.settled();
  await expect.poll(page.shown).toEqual({ src: spare, fallback: true });
  setGiven({ address: broken });
  flush();
  expect(page.shown()).toEqual({ src: spare, fallback: true });
  expect(failures).toBe(1);
});

test("a src that onError changes is shown in place of the fallback", async () => {
  const [src, setSrc] = createSignal(broken);
  using page = mounted(() => (
    <Image alt="A tea house" src={src()} fallbackSrc={spare} onError={() => setSrc(photo)} />
  ));
  await page.settled();
  await expect.poll(page.shown).toEqual({ src: photo, fallback: false });
});

test("a guess that is taken back before it was shown leaves the fallback, and the failed photo is not loaded again", async () => {
  const saved = Promise.withResolvers<void>();
  const app: { guess?: (address: string) => void } = {};
  let failures = 0;
  using page = mounted(() => {
    const [address, setAddress] = createOptimistic(broken);
    app.guess = setAddress;
    const size = createMemo(() => {
      const read = address();
      return read === broken ? "small" : new Promise<string>(() => undefined);
    });
    return (
      <Loading fallback={null}>
        <Image
          alt="A tea house"
          src={address()}
          fallbackSrc={spare}
          onError={() => (failures += 1)}
        />
        <p>{size()}</p>
      </Loading>
    );
  });
  await page.settled();
  await expect.poll(page.shown).toEqual({ src: spare, fallback: true });
  const saving = action(function* () {
    app.guess?.(photo);
    yield saved.promise;
  })();
  flush();
  expect(page.shown()).toEqual({ src: spare, fallback: true });
  saved.resolve();
  await saving;
  flush();
  expect(page.shown()).toEqual({ src: spare, fallback: true });
  expect(failures).toBe(1);
});

test("an image that failed before the page listened fails once more for who listens now, and one with no address is left alone", async () => {
  const failed = document.createElement("img");
  await new Promise((resolve) => {
    failed.addEventListener("error", resolve, { once: true });
    failed.src = broken;
  });
  const again = new Promise((resolve) => failed.addEventListener("error", resolve));
  reloadIfFailedBeforeHydration(failed);
  await again;
  expect(failed.getAttribute("src")).toBe(broken);

  const empty = document.createElement("img");
  reloadIfFailedBeforeHydration(empty);
  expect(empty.hasAttribute("src")).toBe(false);
});

test("an image that is shown or still loads is not loaded again, and no image at all is no error", async () => {
  const shown = document.createElement("img");
  shown.src = photo;
  await shown.decode();
  const loading = document.createElement("img");
  loading.src = drawn("plum");
  expect(loading.complete).toBe(false);

  const written = new MutationObserver(() => undefined);
  for (const image of [shown, loading]) {
    written.observe(image, { attributes: true });
    reloadIfFailedBeforeHydration(image);
  }
  expect(written.takeRecords()).toEqual([]);
  expect(() => reloadIfFailedBeforeHydration(undefined)).not.toThrow();
});
