import { type JSX, render } from "@solidjs/web";
import { createMemo, flush, Loading } from "solid-js";
import { expect, onTestFinished, test, vi } from "vite-plus/test";
import type * as Library from "#/src/index.ts";
import { errorsOfThePage } from "#/tests/errors-of-the-page.ts";

const { DownloadTrigger } = (await import("#/dist/index.js")) as typeof Library;

const nextTask = () => new Promise((resolve) => setTimeout(resolve));

function mount(view: () => JSX.Element) {
  const host = document.createElement("div");
  document.body.append(host);
  const dispose = render(() => <Loading>{view()}</Loading>, host);
  flush();
  return {
    control: () => {
      const control = host.querySelector("button");
      if (control === null) throw new Error("The DownloadTrigger drew no control.");
      return control;
    },
    [Symbol.dispose]: () => {
      dispose();
      host.remove();
    },
  };
}

const control = ({ download, loading }: Library.DownloadTriggerPayload) => (
  <button onClick={download}>{loading() ? "Loading" : "Download"}</button>
);

test("onError is called when data is read from a computation that failed", async () => {
  const refused = new Error("refused");
  const onError = vi.fn();
  using mounted = mount(() => {
    const report = createMemo((): Promise<string> => Promise.reject(refused));
    return (
      <DownloadTrigger data={report()} onError={onError}>
        {control}
      </DownloadTrigger>
    );
  });
  await nextTask();

  mounted.control().click();

  expect(onError).toHaveBeenCalledTimes(1);
  expect(onError.mock.calls[0]?.[0]).toHaveProperty("cause", refused);
});

test("a data function that reads what is still loading saves nothing, raises nothing and ends loading, and saves once it is there", async () => {
  const answer = Promise.withResolvers<string>();
  const onError = vi.fn();
  const onDownloadComplete = vi.fn();
  using _click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => undefined);
  using mounted = mount(() => {
    const report = createMemo(() => answer.promise);
    return (
      <DownloadTrigger
        data={() => report()}
        onError={onError}
        onDownloadComplete={onDownloadComplete}
      >
        {control}
      </DownloadTrigger>
    );
  });

  mounted.control().click();
  await nextTask();
  expect(onError, "while it loads").not.toHaveBeenCalled();
  expect(onDownloadComplete, "while it loads").not.toHaveBeenCalled();
  expect(mounted.control().textContent).toBe("Download");

  answer.resolve("box,price");
  await nextTask();
  mounted.control().click();
  await nextTask();
  expect(onDownloadComplete, "once it is there").toHaveBeenCalledTimes(1);
  expect(onError).not.toHaveBeenCalled();
});

test("the control is given none of the props that DownloadTrigger reads", () => {
  const given: string[] = [];
  using _mounted = mount(() => (
    <DownloadTrigger
      data="text"
      fileName="a.txt"
      mimeType="text/plain"
      onDownloadComplete={() => undefined}
      onError={() => undefined}
      {...{ title: "Report" }}
    >
      {(payload) => {
        given.push(...Object.keys(payload));
        return control(payload);
      }}
    </DownloadTrigger>
  ));
  expect(given.toSorted()).toEqual(["download", "loading", "title"]);
});

test("a press while the name of the file is still loading saves nothing and raises nothing", async () => {
  const answer = Promise.withResolvers<string>();
  using click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => undefined);
  const errors = errorsOfThePage();
  using mounted = mount(() => {
    const name = createMemo(() => answer.promise);
    return (
      <DownloadTrigger data="text" fileName={name()}>
        {control}
      </DownloadTrigger>
    );
  });
  mounted.control().click();
  expect(click).not.toHaveBeenCalled();
  answer.resolve("a.txt");
  await nextTask();
  flush();
  mounted.control().click();
  expect(click).toHaveBeenCalledTimes(1);
  expect(errors).not.toHaveBeenCalled();
});

test("the file is saved with no click that the page hears but the user's own, and keeps its name to the browser unless one is given", () => {
  const files: string[] = [];
  const heard: string[] = [];
  using listening = {
    controller: new AbortController(),
    [Symbol.dispose]() {
      this.controller.abort();
    },
  };
  const { signal } = listening.controller;
  window.addEventListener(
    "click",
    (event) => {
      if (!(event.target instanceof HTMLAnchorElement)) return;
      event.preventDefault();
      files.push(event.target.download);
    },
    { capture: true, signal },
  );
  document.body.addEventListener(
    "click",
    ({ target }) => heard.push((target as HTMLElement).localName),
    { signal },
  );
  for (const fileName of [undefined, "prices.csv"]) {
    using mounted = mount(() => (
      <DownloadTrigger data="box,price" fileName={fileName}>
        {control}
      </DownloadTrigger>
    ));
    mounted.control().click();
  }
  expect(files).toEqual(["", "prices.csv"]);
  expect(heard).toEqual(["button", "button"]);
});

test("a press while the data itself is still loading tells no error", async () => {
  const answer = Promise.withResolvers<string>();
  const onError = vi.fn();
  using click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => undefined);
  using mounted = mount(() => {
    const report = createMemo(() => answer.promise);
    return (
      <DownloadTrigger data={report()} onError={onError}>
        {control}
      </DownloadTrigger>
    );
  });
  mounted.control().click();
  expect(onError).not.toHaveBeenCalled();
  expect(click).not.toHaveBeenCalled();
  answer.resolve("box,price");
  await nextTask();
  flush();
  mounted.control().click();
  expect(click).toHaveBeenCalledTimes(1);
});

test("a text becomes a file of its type and a Blob is saved as it is, from an address that is given up a second later, and no link stays on the page", async () => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  onTestFinished(() => void vi.useRealTimers());
  using _click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => undefined);
  using made = vi.spyOn(URL, "createObjectURL");
  using givenUp = vi.spyOn(URL, "revokeObjectURL");
  const picture = new Blob(["<svg/>"], { type: "image/svg+xml" });
  for (const data of ["box,price", picture]) {
    using mounted = mount(() => (
      <DownloadTrigger data={data} mimeType="text/csv">
        {control}
      </DownloadTrigger>
    ));
    mounted.control().click();
  }
  const [[text], [blob]] = made.mock.calls as [Blob][];
  expect(text.type).toBe("text/csv");
  expect(blob).toBe(picture);
  expect(document.querySelectorAll("a[download]").length).toBe(0);
  vi.advanceTimersByTime(999);
  expect(givenUp).not.toHaveBeenCalled();
  vi.advanceTimersByTime(1);
  expect(givenUp.mock.calls).toEqual(made.mock.results.map(({ value }) => [value]));
  expect(await text.text()).toBe("box,price");
});
