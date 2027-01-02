import { type Accessor, createMemo, createSignal, Loading, Show } from "solid-js";
import { afterEach, beforeEach, expect, test, vi } from "vite-plus/test";
import type { LibraryExports } from "../../../scripts/library-exports.ts";
import { builtLibraries } from "../../../tests/support/built-libraries.ts";
import {
  openSolidDiagnosticsGate,
  type SolidDiagnosticsGate,
} from "../../../tests/support/solid-diagnostics.ts";
import { shown } from "#/tests/popover-pages.tsx";

const { SlideConfirm } = await builtLibraries<LibraryExports>();

let gate: SolidDiagnosticsGate;

beforeEach(() => {
  gate = openSolidDiagnosticsGate({ exclusive: true });
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "performance"] });
});

afterEach(() => {
  vi.useRealTimers();
  expect(gate.finishDescribed()).toEqual([]);
});

const label = "Slide to pay";
const hint = "Press again to pay";

const spoken = () =>
  [...document.querySelectorAll("[aria-live]")].map(({ textContent }) => textContent).join("");

const ways = ["a slide", "a second press"] as const;

test.for(ways)(
  "after %s whose action loads something else again the button fails, and shows its label and its handle at the start, while that still loads",
  async (way) => {
    const loads = [Promise.withResolvers<string>(), Promise.withResolvers<string>()];
    const [version, setVersion] = createSignal(0);
    const List = () => {
      const items = createMemo(() => loads[version()].promise);
      return <p data-testid="list">{items()}</p>;
    };
    using page = shown(() => (
      <>
        <SlideConfirm
          data-testid="button"
          label={label}
          hint={hint}
          onConfirm={() => {
            setVersion(1);
            return Promise.reject(new Error("refused"));
          }}
          onError={() => undefined}
        />
        <Loading fallback="Loading">
          <List />
        </Loading>
      </>
    ));
    const pass = (ms: number) => vi.advanceTimersByTimeAsync(ms);
    loads[0].resolve("the first list");
    await pass(0);
    const button = page.get("button");
    const partOf = (name: string) => {
      const part = button.querySelector<HTMLElement>(`.osechi-SlideConfirm-${name}`);
      if (part === null) throw new Error(`the button renders no ${name}.`);
      return part;
    };
    const end = partOf("rail").offsetWidth;
    const pointer = (type: string, clientX = 0) =>
      partOf("handle").dispatchEvent(
        new PointerEvent(type, { bubbles: true, clientX, isPrimary: true, pointerId: 1 }),
      );
    if (way === "a slide") {
      pointer("pointerdown");
      pointer("pointermove", end);
      pointer("pointerup", end);
      button.dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 1 }));
    } else {
      button.click();
      await pass(600);
      button.click();
    }
    await pass(0);
    expect(page.get("list").textContent, "still loads").toBe("the first list");
    expect({
      status: button.dataset.status,
      text: button.querySelector("[data-shown]")?.textContent,
      place: partOf("track").style.getPropertyValue("--slide-confirm-progress") || "0",
    }).toEqual({ status: "failed", text: label, place: "0" });
    loads[1].resolve("the second list");
    await pass(0);
    expect(page.get("list").textContent).toBe("the second list");
  },
);

type Loaded = { readonly items: Accessor<number>; readonly onConfirm: () => void };
const own = { "data-testid": "button", label, hint } as const;

const loading = {
  disabled: ({ items, onConfirm }: Loaded) => (
    <SlideConfirm {...own} onConfirm={onConfirm} disabled={items() === 0} />
  ),
  "data-disabled": ({ items, onConfirm }: Loaded) => (
    <SlideConfirm {...own} onConfirm={onConfirm} data-disabled={items() === 0} />
  ),
  status: ({ items, onConfirm }: Loaded) => (
    <SlideConfirm {...own} onConfirm={onConfirm} status={items() === 0 ? "done" : "idle"} />
  ),
};

test.for(Object.keys(loading) as (keyof typeof loading)[])(
  "while what gives its %s loads again, the handle still follows the finger and Escape still gives the slide up",
  async (given) => {
    const onConfirm = vi.fn();
    const loads = [Promise.withResolvers<number>(), Promise.withResolvers<number>()];
    const [version, setVersion] = createSignal(0);
    const Pay = () => {
      const items = createMemo(() => loads[version()].promise);
      return <Show when={items()}>{loading[given]({ items, onConfirm })}</Show>;
    };
    using page = shown(() => (
      <Loading fallback="Loading">
        <Pay />
      </Loading>
    ));
    const pass = (ms: number) => vi.advanceTimersByTimeAsync(ms);
    loads[0].resolve(3);
    await pass(0);
    const button = page.get("button");
    const handle = button.querySelector<HTMLElement>(".osechi-SlideConfirm-handle");
    const track = button.querySelector<HTMLElement>(".osechi-SlideConfirm-track");
    const rail = button.querySelector<HTMLElement>(".osechi-SlideConfirm-rail");
    if (handle === null || track === null || rail === null) throw new Error("a part is missing.");
    const end = rail.offsetWidth;
    const pointer = (type: string, clientX = 0) =>
      handle.dispatchEvent(
        new PointerEvent(type, { bubbles: true, clientX, isPrimary: true, pointerId: 1 }),
      );
    setVersion(1);
    await pass(0);
    pointer("pointerdown");
    pointer("pointermove", end / 2);
    await pass(0);
    expect(Number(track.style.getPropertyValue("--slide-confirm-progress"))).toBeCloseTo(0.5, 1);
    expect("sliding" in handle.dataset).toBe(true);
    document.dispatchEvent(new KeyboardEvent("keydown", { bubbles: true, key: "Escape" }));
    pointer("pointermove", end);
    pointer("pointerup", end);
    await pass(0);
    expect(track.style.getPropertyValue("--slide-confirm-progress")).toBe("");
    expect(onConfirm).not.toHaveBeenCalled();
    loads[1].resolve(4);
    await pass(0);
  },
);

test.for(["label", "failedLabel"] as const)(
  "one element as label and one as hint each show in every status that needs them, with %s after a failure",
  async (after) => {
    const [status, setStatus] = createSignal<"idle" | "done" | "failed">("idle");
    const words = document.createElement("b");
    words.textContent = "Slide to pay the whole amount of the invoice";
    const help = document.createElement("i");
    help.textContent = hint;
    const failedLabel = after === "label" ? undefined : "Not paid";
    using page = shown(() => (
      <SlideConfirm
        label={words}
        hint={help}
        failedLabel={failedLabel}
        status={status()}
        onConfirm={() => undefined}
      />
    ));
    const button = page.host.querySelector("button") ?? expect.fail("no button");
    const read = () => button.querySelector("[data-shown]") ?? expect.fail("nothing shown");
    const showsTheWords = () => {
      expect(read().contains(words)).toBe(true);
    };
    showsTheWords();
    button.click();
    await vi.advanceTimersByTimeAsync(0);
    expect(read().contains(help)).toBe(true);
    await vi.advanceTimersByTimeAsync(3000);
    showsTheWords();
    for (const next of ["failed", "idle", "failed", "done", "idle"] as const) {
      setStatus(next);
      await vi.advanceTimersByTimeAsync(0);
      if (next === "idle") showsTheWords();
      if (next !== "failed") continue;
      if (failedLabel === undefined) showsTheWords();
      else expect(read().textContent).toBe(failedLabel);
      button.click();
      await vi.advanceTimersByTimeAsync(0);
      expect(read().contains(help), "the hint after a failure").toBe(true);
      await vi.advanceTimersByTimeAsync(3000);
    }
  },
);

test.for([
  ["label", "Slide to pay 5", "Slide to pay 6"],
  ["hint", label, label],
  ["failedLabel", "Not paid 5", "Not paid 6"],
] as const)(
  "a refused action fails at once while the text of its %s still loads again",
  async ([prop, before, after]) => {
    const loads = [Promise.withResolvers<string>(), Promise.withResolvers<string>()];
    const [version, setVersion] = createSignal(0);
    const Payment = () => {
      const total = createMemo(() => loads[version()].promise);
      return (
        <SlideConfirm
          data-testid="button"
          label={prop === "label" ? `Slide to pay ${total()}` : label}
          hint={prop === "hint" ? `Press again to pay ${total()}` : hint}
          failedLabel={prop === "failedLabel" ? `Not paid ${total()}` : undefined}
          onConfirm={() => {
            setVersion(1);
            return Promise.reject(new Error("refused"));
          }}
          onError={() => undefined}
        />
      );
    };
    using page = shown(() => (
      <Loading fallback="Loading">
        <Payment />
      </Loading>
    ));
    const pass = (ms: number) => vi.advanceTimersByTimeAsync(ms);
    loads[0].resolve("5");
    await pass(0);
    const button = page.get("button");
    const now = () => [button.dataset.status, button.querySelector("[data-shown]")?.textContent];
    button.click();
    await pass(600);
    button.click();
    await pass(0);
    expect(now(), "while it loads").toEqual(["failed", before]);
    loads[1].resolve("6");
    await pass(0);
    expect(now(), "once it has loaded").toEqual(["failed", after]);
  },
);

test("the label never shows a new amount while onConfirm still reads the old one", async () => {
  const quotes = { 5: Promise.withResolvers<string>(), 6: Promise.withResolvers<string>() };
  const [amount, setAmount] = createSignal<5 | 6>(5);
  const paid = vi.fn<(amount: number) => void>();
  const Quote = () => {
    const quote = createMemo(() => quotes[amount()].promise);
    return <output>{quote()}</output>;
  };
  using page = shown(() => (
    <>
      <SlideConfirm
        data-testid="button"
        label={`Pay ${amount()}`}
        hint={hint}
        onConfirm={() => paid(amount())}
        resetAfter={0}
      />
      <Loading fallback="Loading">
        <Quote />
      </Loading>
    </>
  ));
  const pass = (ms: number) => vi.advanceTimersByTimeAsync(ms);
  quotes[5].resolve("a quote for 5");
  await pass(0);
  const button = page.get("button");
  const payWhatItShows = async () => {
    const words = button.querySelector("[data-shown]")?.textContent;
    button.click();
    await pass(600);
    button.click();
    await pass(1);
    expect(words).toBe(`Pay ${paid.mock.lastCall?.[0]}`);
  };
  setAmount(6);
  await pass(0);
  await payWhatItShows();
  quotes[6].resolve("a quote for 6");
  await pass(0);
  await payWhatItShows();
  expect(paid).toHaveBeenLastCalledWith(6);
});

test.for(["doneLabel", "failedLabel"] as const)(
  "a %s that gets its words while another part of the page still loads leaves no moment without words, and they are read out",
  async (prop) => {
    const loads = [Promise.withResolvers<string>(), Promise.withResolvers<string>()];
    const [version, setVersion] = createSignal<0 | 1>(0);
    const List = () => {
      const items = createMemo(() => loads[version()].promise);
      return <p>{items()}</p>;
    };
    const words = () => (version() === 1 ? "The words" : undefined);
    using page = shown(() => (
      <>
        <SlideConfirm
          data-testid="button"
          label={label}
          hint={hint}
          doneLabel={prop === "doneLabel" ? words() : undefined}
          failedLabel={prop === "failedLabel" ? words() : undefined}
          resetAfter={Infinity}
          onConfirm={() => {
            setVersion(1);
            if (prop === "failedLabel") throw new Error("refused");
          }}
          onError={() => undefined}
        />
        <Loading fallback="Loading">
          <List />
        </Loading>
      </>
    ));
    const pass = (ms: number) => vi.advanceTimersByTimeAsync(ms);
    loads[0].resolve("the first list");
    await pass(0);
    const button = page.get("button");
    const wordsOfTheButton = () =>
      [...button.querySelectorAll("[data-shown], [data-named]")]
        .map(({ textContent }) => textContent)
        .join("");
    button.click();
    await pass(600);
    button.click();
    await pass(0);
    expect([button.dataset.status, wordsOfTheButton()], "while it loads").toEqual([
      prop === "doneLabel" ? "done" : "failed",
      label,
    ]);
    loads[1].resolve("the second list");
    await pass(0);
    expect(wordsOfTheButton(), "once it has loaded").toBe("The words");
    await pass(600);
    expect(spoken(), "read out").toBe("The words");
  },
);

test("a refused action fails at once while its failedLabel loads for the first time", async () => {
  const reason = Promise.withResolvers<string>();
  const [isRefused, setRefused] = createSignal(false);
  const Payment = () => {
    const why = createMemo(() => reason.promise);
    return (
      <SlideConfirm
        data-testid="button"
        label={label}
        hint={hint}
        failedLabel={isRefused() ? why() : undefined}
        onConfirm={() => {
          setRefused(true);
          return Promise.reject(new Error("refused"));
        }}
        onError={() => undefined}
      />
    );
  };
  using page = shown(() => (
    <Loading fallback="Loading">
      <Payment />
    </Loading>
  ));
  const pass = (ms: number) => vi.advanceTimersByTimeAsync(ms);
  await pass(0);
  const button = page.get("button");
  const now = () => [button.dataset.status, button.querySelector("[data-shown]")?.textContent];
  button.click();
  await pass(600);
  button.click();
  await pass(0);
  expect(now(), "while it loads").toEqual(["failed", label]);
  reason.resolve("No money");
  await pass(0);
  expect(now(), "once it has loaded").toEqual(["failed", "No money"]);
});
